import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, DSEM3, hhmm, novoId } from '../util'
import { Confirmar, Head, Ico, Sheet } from '../ui'

// Ordem de exibição: segunda a domingo (getDay: 1..6, 0)
export const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0]
const paraMin = (v) => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + m }

export function resumoPadrao(p) {
  const n = (d) => ((p.dias || {})[String(d)] || []).length
  const uteis = [1, 2, 3, 4, 5].map(n)
  const iguais = uteis.every((x) => x === uteis[0])
  const partes = iguais ? [`seg–sex: ${uteis[0]} blocos`] : [1, 2, 3, 4, 5].map((d) => `${DSEM3[d].toLowerCase()}: ${n(d)}`)
  return [...partes, `sáb: ${n(6)}`, `dom: ${n(0)}`].join(' · ')
}

export default function Padroes({ onMapa, ir }) {
  const { lista, criar, lote } = useStore()
  const [editar, setEditar] = useState(null)
  const padroes = lista('padrao').sort((a, b) => (b.principal ? 1 : 0) - (a.principal ? 1 : 0) || (a.nome < b.nome ? -1 : 1))

  function duplicar(p) {
    const id = criar('padrao', { nome: p.nome + ' (cópia)', principal: false, dias: JSON.parse(JSON.stringify(p.dias || {})), ...(p.blocos ? { blocos: JSON.parse(JSON.stringify(p.blocos)) } : {}) })
    setEditar(id)
  }
  function principal(p) {
    lote(padroes.map((x) => ({ op: 'mudar', tipo: 'padrao', id: x.id, dados: { principal: x.id === p.id } })))
  }

  return (
    <>
      <Head eyebrow="Como organizo meu tempo" titulo="DRD" q="Meus modelos de blocos de tempo" onMapa={onMapa}
        botoes={<button className="rbtn" onClick={() => setEditar(criar('padrao', { nome: 'Novo DRD', principal: !padroes.length, dias: {} }))} aria-label="Novo DRD" title="Novo DRD"><Ico n="plus" /></button>} />
      <p className="muted small" style={{ marginTop: -6 }}>Cada DRD diz quais blocos cada dia da semana tem, por exemplo “Rotina normal” e “Férias”. Em <a href="#semana">Semana › Blocos</a> você escolhe o DRD da semana e encaixa as tarefas nos blocos.</p>
      <div className="grid1" style={{ marginTop: 14 }}>
        {padroes.map((p) => (
          <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="row-actions" style={{ justifyContent: 'space-between' }}>
              <h3>{p.nome}</h3>
              {p.principal ? <span className="tag a-fin">DRD principal</span> : <button className="btn sm" onClick={() => principal(p)}>Tornar principal</button>}
            </div>
            <span className="small muted">{resumoPadrao(p)}</span>
            <div className="row-actions">
              <button className="btn sm pri" onClick={() => setEditar(p.id)}><Ico n="pen" /> Editar blocos</button>
              <button className="btn sm" onClick={() => duplicar(p)}>Duplicar</button>
            </div>
          </div>
        ))}
        {!padroes.length && <div className="vazio">Nenhum DRD ainda.<button className="btn sm pri" onClick={() => setEditar(criar('padrao', { nome: 'Rotina normal', principal: true, dias: {} }))}><Ico n="plus" /> Criar DRD</button></div>}
      </div>
      {editar && <EditarPadrao id={editar} onFechar={() => setEditar(null)} />}
    </>
  )
}

// Lista única de blocos, cada um com os dias da semana em que vale.
function paraLista(p) {
  if (Array.isArray(p.blocos)) return p.blocos.map((b) => ({ ...b, dias: [...(b.dias || [])], _k: novoId() }))
  const grupos = {}
  for (const d of ORDEM_DIAS) {
    for (const b of (p.dias || {})[String(d)] || []) {
      const k = [b.nome, b.area ?? '', b.inicio, b.fim].join('|')
      if (!grupos[k]) grupos[k] = { nome: b.nome, area: b.area ?? null, inicio: b.inicio, fim: b.fim, dias: [], _k: novoId() }
      grupos[k].dias.push(d)
    }
  }
  return Object.values(grupos)
}

function EditarPadrao({ id, onFechar }) {
  const { um, mudar, remover, lista } = useStore()
  const p = um('padrao', id)
  const [nome, setNome] = useState(p ? p.nome : '')
  const [blocos, setBlocos] = useState(() => (p ? paraLista(p) : []))
  const [ver, setVer] = useState('todos')
  const [conf, setConf] = useState(false)
  if (!p) return null
  const muda = (k, campo, v) => setBlocos((l) => l.map((b) => (b._k === k ? { ...b, [campo]: v } : b)))
  const alternaDia = (k, d) => setBlocos((l) => l.map((b) => (b._k === k ? { ...b, dias: b.dias.includes(d) ? b.dias.filter((x) => x !== d) : [...b.dias, d] } : b)))
  const visiveis = blocos.filter((b) => ver === 'todos' || b.dias.includes(ver)).sort((a, b) => a.inicio - b.inicio)
  function novo() {
    const base = visiveis.length ? visiveis[visiveis.length - 1].fim : 540
    const ini = Math.min(base, 1380)
    setBlocos((l) => [...l, { _k: novoId(), nome: 'Novo bloco', area: 'neutro', inicio: ini, fim: Math.min(ini + 60, 1439), dias: ver === 'todos' ? [1, 2, 3, 4, 5] : [ver] }])
  }
  function salvar() {
    const limpos = blocos.map(({ _k, ...b }) => ({ ...b, nome: (b.nome || '').trim() || 'Bloco', fim: Math.max(b.fim, b.inicio + 15), dias: ORDEM_DIAS.filter((d) => b.dias.includes(d)) }))
      .sort((a, b) => a.inicio - b.inicio)
    const dias = {}
    for (const d of ORDEM_DIAS) dias[String(d)] = limpos.filter((b) => b.dias.includes(d)).map(({ dias: _, ...b }) => b)
    mudar('padrao', id, { nome: nome.trim() || 'DRD', blocos: limpos, dias })
    onFechar()
  }
  const contar = (d) => blocos.filter((b) => b.dias.includes(d)).length
  if (conf) return <Confirmar texto={`Excluir o DRD “${p.nome}”? Os blocos já criados nas semanas continuam.`} onSim={() => { remover('padrao', id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo="Editar DRD" onFechar={onFechar} largo>
      <div className="field"><label htmlFor="pd-n">Nome</label><input type="text" id="pd-n" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Férias" /></div>
      <div className="field"><label>Mostrar</label>
        <div className="chips">
          <button className="chip" aria-pressed={ver === 'todos'} onClick={() => setVer('todos')}>Todos os blocos <span className="small muted">{blocos.length}</span></button>
          {ORDEM_DIAS.map((d) => <button key={d} className="chip" aria-pressed={ver === d} onClick={() => setVer(d)}>{DSEM3[d]} <span className="small muted">{contar(d)}</span></button>)}
        </div>
      </div>
      <h2>{ver === 'todos' ? 'Blocos' : 'Blocos de ' + DSEM3[ver].toLowerCase()}</h2>
      <div className="pblocos">
        {visiveis.map((b) => (
          <div key={b._k} className={`pbrow a-${b.area || 'neutro'}`}>
            <input type="text" value={b.nome} onChange={(e) => muda(b._k, 'nome', e.target.value)} aria-label="Nome do bloco" className="pb-nome" />
            <select value={b.area || ''} onChange={(e) => muda(b._k, 'area', e.target.value || null)} aria-label="Área">
              {Object.entries(AREAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="neutro">Geral</option><option value="">Pausa</option>
            </select>
            <input type="time" value={hhmm(b.inicio)} onChange={(e) => muda(b._k, 'inicio', paraMin(e.target.value))} aria-label="Início" />
            <input type="time" value={hhmm(b.fim)} onChange={(e) => muda(b._k, 'fim', paraMin(e.target.value))} aria-label="Fim" />
            <button className="iconbtn" onClick={() => setBlocos((l) => l.filter((x) => x._k !== b._k))} aria-label="Remover bloco"><Ico n="trash" s={16} /></button>
            <div className="pb-dias" role="group" aria-label="Dias em que este bloco vale">
              {ORDEM_DIAS.map((d) => <button key={d} type="button" className="pb-dia" aria-pressed={b.dias.includes(d)} onClick={() => alternaDia(b._k, d)}>{DSEM3[d]}</button>)}
            </div>
          </div>
        ))}
        {!visiveis.length && <p className="small muted">{ver === 'todos' ? 'Nenhum bloco ainda.' : 'Nenhum bloco neste dia (dia livre).'}</p>}
      </div>
      <div className="row-actions" style={{ marginTop: 10 }}><button className="btn sm" onClick={novo}><Ico n="plus" /> Bloco</button>
        <span className="small muted">Marque em cada bloco os dias em que ele acontece.</span></div>
      <div className="navrow">
        {lista('padrao').length > 1 ? <button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir DRD</button> : <span />}
        <button className="btn pri" onClick={salvar}>Salvar</button>
      </div>
    </Sheet>
  )
}
