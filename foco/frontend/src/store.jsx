import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, NaoAutorizado } from './api'
import { novoId } from './util'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const paraMapa = (tudo) => {
  const m = {}
  for (const [tipo, lista] of Object.entries(tudo || {})) {
    m[tipo] = {}
    for (const r of lista) m[tipo][r.id] = r
  }
  return m
}

export function StoreProvider({ children, aoSair }) {
  const [dados, setDados] = useState(null)
  const [erroCarga, setErroCarga] = useState('')
  const [pendentes, setPendentes] = useState(0)
  const [toastMsg, setToastMsg] = useState('')
  const pend = useRef(0)
  const tTimer = useRef(null)

  const toast = useCallback((msg) => {
    setToastMsg(msg)
    clearTimeout(tTimer.current)
    tTimer.current = setTimeout(() => setToastMsg(''), 2800)
  }, [])

  const carregar = useCallback(async () => {
    try {
      const t = await api.tudo()
      setDados(paraMapa(t))
      setErroCarga('')
    } catch (e) {
      if (e instanceof NaoAutorizado) return aoSair()
      setErroCarga(e.message || 'Sem conexão.')
    }
  }, [aoSair])

  useEffect(() => { carregar() }, [carregar])

  // Ao voltar para o app (trocou do celular para o computador, por exemplo), busca o que mudou.
  useEffect(() => {
    const ver = () => { if (document.visibilityState === 'visible' && pend.current === 0) carregar() }
    document.addEventListener('visibilitychange', ver)
    window.addEventListener('focus', ver)
    window.addEventListener('hashchange', ver)
    return () => { document.removeEventListener('visibilitychange', ver); window.removeEventListener('focus', ver); window.removeEventListener('hashchange', ver) }
  }, [carregar])

  const enviar = useCallback(async (fn) => {
    pend.current++; setPendentes(pend.current)
    try {
      return await fn()
    } catch (e) {
      if (e instanceof NaoAutorizado) { aoSair(); return }
      toast('Não salvou: ' + (e.message || 'sem conexão') + '. Tente de novo.')
      carregar()
    } finally {
      pend.current--; setPendentes(pend.current)
    }
  }, [aoSair, carregar, toast])

  const local = (fn) => setDados((d) => { const n = { ...d }; fn(n); return n })

  const acoes = useMemo(() => ({
    criar(tipo, obj) {
      const id = obj.id || novoId()
      const reg = { ...obj, id }
      local((n) => { n[tipo] = { ...(n[tipo] || {}), [id]: reg } })
      enviar(() => api.criar(tipo, reg))
      return id
    },
    mudar(tipo, id, patch) {
      local((n) => { n[tipo] = { ...(n[tipo] || {}), [id]: { ...((n[tipo] || {})[id] || { id }), ...patch } } })
      enviar(() => api.mudar(tipo, id, patch))
    },
    remover(tipo, id) {
      local((n) => { const m = { ...(n[tipo] || {}) }; delete m[id]; n[tipo] = m })
      enviar(() => api.remover(tipo, id))
    },
    lote(ops) {
      local((n) => {
        for (const op of ops) {
          const m = { ...(n[op.tipo] || {}) }
          if (op.op === 'remover') delete m[op.id]
          else m[op.id] = op.op === 'mudar' ? { ...(m[op.id] || { id: op.id }), ...op.dados } : { ...op.dados, id: op.id }
          n[op.tipo] = m
        }
      })
      enviar(() => api.lote(ops))
    },
    enviarFoto: (blob) => enviar(() => api.foto(blob)),
    carregar,
    toast,
  }), [enviar, carregar, toast])

  const lista = useCallback((tipo) => Object.values((dados && dados[tipo]) || {}), [dados])
  const um = useCallback((tipo, id) => ((dados && dados[tipo]) || {})[id], [dados])

  const valor = { dados, lista, um, pendentes, erroCarga, toastMsg, ...acoes }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
