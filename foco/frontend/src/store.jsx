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

  // Desfazer: antes de cada mudança, guarda as operações que voltam como estava.
  // Mudanças feitas em menos de 1 s (um mesmo toque) viram um passo só.
  const dadosRef = useRef(null)
  dadosRef.current = dados
  const historico = useRef([])
  const [desfazerAte, setDesfazerAte] = useState(0)
  const tDesf = useRef(null)
  const mostrarDesfazer = useCallback(() => {
    const ate = Date.now() + 8000
    setDesfazerAte(ate)
    clearTimeout(tDesf.current)
    tDesf.current = setTimeout(() => setDesfazerAte(0), 8000)
  }, [])
  const guardar = useCallback((ops) => {
    const base = dadosRef.current || {}
    const sim = {}
    const pega = (tipo, id) => { const k = tipo + '\u0000' + id; return k in sim ? sim[k] : ((base[tipo] || {})[id]) }
    const volta = []
    for (const op of ops) {
      const antes = pega(op.tipo, op.id)
      if (op.op === 'remover') { if (antes) volta.push({ op: 'criar', tipo: op.tipo, id: op.id, dados: antes }); sim[op.tipo + '\u0000' + op.id] = undefined }
      else if (op.op === 'criar' || !antes) { volta.push(antes ? { op: 'criar', tipo: op.tipo, id: op.id, dados: antes } : { op: 'remover', tipo: op.tipo, id: op.id }); sim[op.tipo + '\u0000' + op.id] = { ...op.dados, id: op.id } }
      else {
        const prev = {}
        for (const k of Object.keys(op.dados || {})) prev[k] = k in antes ? antes[k] : null
        volta.push({ op: 'mudar', tipo: op.tipo, id: op.id, dados: prev })
        sim[op.tipo + '\u0000' + op.id] = { ...antes, ...op.dados }
      }
    }
    if (!volta.length) return
    volta.reverse()
    const h = historico.current
    const ult = h[h.length - 1]
    if (ult && Date.now() - ult.em < 1000) { ult.ops = [...volta, ...ult.ops]; ult.em = Date.now() }
    else h.push({ ops: volta, em: Date.now() })
    if (h.length > 30) h.shift()
    mostrarDesfazer()
  }, [mostrarDesfazer])

  const acoes = useMemo(() => ({
    criar(tipo, obj) {
      const id = obj.id || novoId()
      const reg = { ...obj, id }
      guardar([{ op: 'criar', tipo, id, dados: reg }])
      local((n) => { n[tipo] = { ...(n[tipo] || {}), [id]: reg } })
      enviar(() => api.criar(tipo, reg))
      return id
    },
    mudar(tipo, id, patch) {
      guardar([{ op: 'mudar', tipo, id, dados: patch }])
      local((n) => { n[tipo] = { ...(n[tipo] || {}), [id]: { ...((n[tipo] || {})[id] || { id }), ...patch } } })
      enviar(() => api.mudar(tipo, id, patch))
    },
    remover(tipo, id) {
      guardar([{ op: 'remover', tipo, id }])
      local((n) => { const m = { ...(n[tipo] || {}) }; delete m[id]; n[tipo] = m })
      enviar(() => api.remover(tipo, id))
    },
    lote(ops, semDesfazer) {
      if (!semDesfazer) guardar(ops)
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
    desfazer() {
      const passo = historico.current.pop()
      if (!passo) { setDesfazerAte(0); return }
      acoesRef.current.lote(passo.ops, true)
      toast('Desfeito')
      if (historico.current.length) mostrarDesfazer(); else setDesfazerAte(0)
    },
    carregar,
    toast,
  }), [enviar, carregar, toast, guardar, mostrarDesfazer])
  const acoesRef = useRef(acoes)
  acoesRef.current = acoes

  const lista = useCallback((tipo) => Object.values((dados && dados[tipo]) || {}), [dados])
  const um = useCallback((tipo, id) => ((dados && dados[tipo]) || {})[id], [dados])

  const valor = { dados, lista, um, pendentes, erroCarga, toastMsg, podeDesfazer: desfazerAte > 0, ...acoes }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
