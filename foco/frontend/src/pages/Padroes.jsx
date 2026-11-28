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
    const id = criar('padrao', { nome: p.nome + ' (cópia)', principal: false, dias: JSON.parse(JSON.stringify(p.dias || {})) })
    setEditar(id)
  }
  function principal(p) {
    lote(padroes.map((x) => ({ op: 'mudar', tipo: 'padrao', id: x.id, dados: { principal: x.id === p.id } })))
  }

  return (
    <>
      <Head eyebrow="Como organizo meu tempo" titulo="Padrões de tempo" q="Cada semana usa um padrão de blocos" onMapa={onMapa}
        botoes={<button className="rbtn" onClick={() => setEditar(criar('padrao', { nome: 'Novo padrão', principal: !padroes.length, dias: {} }))} aria-label="Novo padrão" title="Novo padrão"><Ico n="plus" /></button>} />
      <p className="muted small" style={{ marginTop: -6 }}>Um padrão diz quais blocos cada dia da semana tem, por exemplo “Rotina normal” e “Férias”. Em <a href="#semana">Semana › Blocos</a> você escolhe o padrão da semana e encaixa as tarefas nos blocos.</p>
      <div className="grid1" style={{ marginTop: 14 }}>
        {padroes.map((p) => (
          <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="row-actions" style={{ justifyContent: 'space-between' }}>
              <h3>{p.nome}</h3>
              {p.principal ? <span className="tag a-fin">Padrão principal</span> : <button className="btn sm" onClick={() => principal(p)}>Tornar principal</button>}
            </div>
            <span className="small muted">{resumoPadrao(p)}</span>
            <div className="row-actions">
              <button className="btn sm pri" onClick={() => setEditar(p.id)}><Ico n="pen" /> Editar blocos</button>
              <button className="btn sm" onClick={() => duplicar(p)}>Duplicar</button>
            </div>
          </div>
        ))}
        {!padroes.length && <div className="vazio">Nenhum padrão ainda.<button className="btn sm pri" onClick={() => setEditar(criar('padrao', { nome: 'Rotina normal', principal: true, dias: {} }))}><Ico n="plus" /> Criar padrão</button></div>}
      </div>
      {editar && <EditarPadrao id={editar} onFechar={() => setEditar(null)} />}
    </>
  )
}

function EditarPadrao({ id, onFechar }) {
  const { um, mudar, remover, lista } = useStore()
  const p = um('padrao', id)
  const [nome, setNome] = useState(p ? p.nome : '')
  const [dias, setDias] = useState(() => {
    const d = JSON.parse(JSON.stringify((p && p.dias) || {}))
    for (const k of ORDEM_DIAS) d[k] = (d[k] || []).map((b) => ({ ...b, _k: novoId() }))
    return d
  })
  const [dia, setDia] = useState(1)
  const [conf, setConf] = useState(false)
  if (!p) return null
  const blocos = (dias[dia] || []).slice().sort((a, b) => a.inicio - b.inicio)
  const setBlocos = (lst) => setDias((d) => ({ ...d, [dia]: lst }))
  const muda = (k, campo, v) => setBlocos((dias[dia] || []).map((b) => (b._k === k ? { ...b, [campo]: v } : b)))
  function novo() {
    const ini = blocos.length ? blocos[blocos.length - 1].fim : 540
    setBlocos([...(dias[dia] || []), { _k: novoId(), nome: 'Novo bloco', area: 'neutro', inicio: ini, fim: Math.min(ini + 60, 1439) }])
  }
  function copiar(alvos) {
    setDias((d) => { const n = { ...d }; for (const a of alvos) if (a !== dia) n[a] = (d[dia] || []).map((b) => ({ ...b, _k: novoId() })); return n })
  }
  function salvar() {
    const limpo = {}
    for (const k of ORDEM_DIAS) limpo[String(k)] = (dias[k] || []).map(({ _k, ...b }) => ({ ...b, nome: (b.nome || '').trim() || 'Bloco', fim: Math.max(b.fim, b.inicio + 15) })).sort((a, b) => a.inicio - b.inicio)
    mudar('padrao', id, { nome: nome.trim() || 'Padrão', dias: limpo })
    onFechar()
  }
  if (conf) return <Confirmar texto={`Excluir o padrão “${p.nome}”? Os blocos já criados nas semanas continuam.`} onSim={() => { remover('padrao', id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo="Editar padrão" onFechar={onFechar} largo>
      <div className="field"><label htmlFor="pd-n">Nome</label><input type="text" id="pd-n" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Férias da minha filha" /></div>
      <div className="chips" role="tablist" aria-label="Dia da semana">
        {ORDEM_DIAS.map((d) => <button key={d} className="chip" role="tab" aria-pressed={dia === d} onClick={() => setDia(d)}>{DSEM3[d]} <span className="small muted">{(dias[d] || []).length}</span></button>)}
      </div>
      <h2>Blocos de {DSEM3[dia].toLowerCase()}</h2>
      <div className="pblocos">
        {blocos.map((b) => (
          <div key={b._k} className={`pbrow a-${b.area || 'neutro'}`}>
            <input type="text" value={b.nome} onChange={(e) => muda(b._k, 'nome', e.target.value)} aria-label="Nome do bloco" className="pb-nome" />
            <select value={b.area || ''} onChange={(e) => muda(b._k, 'area', e.target.value || null)} aria-label="Área">
              {Object.entries(AREAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="neutro">Geral</option><option value="">Pausa</option>
            </select>
            <input type="time" value={hhmm(b.inicio)} onChange={(e) => muda(b._k, 'inicio', paraMin(e.target.value))} aria-label="Início" />
            <input type="time" value={hhmm(b.fim)} onChange={(e) => muda(b._k, 'fim', paraMin(e.target.value))} aria-label="Fim" />
            <button className="iconbtn" onClick={() => setBlocos((dias[dia] || []).filter((x) => x._k !== b._k))} aria-label="Remover bloco"><Ico n="trash" s={16} /></button>
          </div>
        ))}
        {!blocos.length && <p className="small muted">Nenhum bloco neste dia (dia livre).</p>}
      </div>
      <div className="row-actions" style={{ marginTop: 10 }}>
        <button className="btn sm" onClick={novo}><Ico n="plus" /> Bloco</button>
        <button className="btn sm" onClick={() => copiar([1, 2, 3, 4, 5])}>Copiar este dia para seg–sex</button>
        <button className="btn sm" onClick={() => copiar(ORDEM_DIAS)}>Copiar para todos os dias</button>
      </div>
      <div className="navrow">
        {lista('padrao').length > 1 ? <button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir padrão</button> : <span />}
        <button className="btn pri" onClick={salvar}>Salvar</button>
      </div>
    </Sheet>
  )
}
