import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { AREAS, DSEM3, RITMO, fimAjustado, fmtMin, hhmm, novoId, pomodorosDoBloco, sobraPomodoros, usaPomodoro } from '../util'
import { Confirmar, Head, Ico, Seg, Sheet, SeletorCor, corBloco, OpcoesBloco, valorBloco, lerValorBloco } from '../ui'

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

function emFaixas(bs) {
  const ord = [...bs].sort((a, b) => a.inicio - b.inicio)
  const fins = []
  const res = ord.map((b) => {
    let i = fins.findIndex((f) => f <= b.inicio)
    if (i < 0) { i = fins.length; fins.push(0) }
    fins[i] = b.fim
    return { b, faixa: i }
  })
  return res.map((r) => ({ ...r, n: fins.length }))
}

/** Visão completa: a semana inteira do DRD numa grade de horários. */
export function GradeDRD({ dias, onDia }) {
  const { um } = useStore()
  const todos = ORDEM_DIAS.flatMap((d) => (dias || {})[String(d)] || [])
  // Mostra sempre o dia inteiro (6h–22h) e estende se houver bloco antes ou depois.
  const ini = Math.min(360, ...todos.map((b) => Math.floor(b.inicio / 60) * 60))
  const fim = Math.max(1320, ...todos.map((b) => Math.ceil(b.fim / 60) * 60))
  const PXM = 0.8
  const horas = []
  for (let m = ini; m <= fim; m += 60) horas.push(m)
  return (
    <>
    <div className="grade">
      <div className="g-head"><span />{ORDEM_DIAS.map((d) => <span key={d}>{DSEM3[d]}</span>)}</div>
      <div className="g-corpo" style={{ height: (fim - ini) * PXM, '--hora': 60 * PXM + 'px' }}>
        <div className="g-horas">{horas.map((m) => <span key={m} style={{ top: (m - ini) * PXM }}>{hhmm(m).slice(0, 2)}h</span>)}</div>
        {ORDEM_DIAS.map((d) => (
          <button key={d} type="button" className="g-dia" onClick={() => onDia && onDia(d)} aria-label={'Ver blocos de ' + DSEM3[d]}>
            {emFaixas((dias || {})[String(d)] || []).map(({ b, faixa, n }, i) => {
              const h = Math.max(22, (b.fim - b.inicio) * PXM - 2)
              return (
                <span key={i} className={`g-blk a-${b.area || 'neutro'} ${b.area ? '' : 'respiro'} ${b.projetoId ? '' : 'sem-projeto'} ${h < 34 ? 'curto' : ''}`} title={`${b.nome} · ${hhmm(b.inicio)}–${hhmm(b.fim)}`}
                  style={{ top: (b.inicio - ini) * PXM, height: h, left: (faixa / n) * 100 + '%', width: 100 / n + '%', ...corBloco(b, um) }}>
                  <b>{b.nome}</b>{h > 30 && <i className="num">{hhmm(b.inicio)} · {fmtMin(b.fim - b.inicio)}</i>}
                </span>
              )
            })}
          </button>
        ))}
      </div>
    </div>
    <p className="g-dica">Deslize a grade para o lado para ver todos os dias ›</p>
    </>
  )
}

/** Quanto tempo por semana vai para cada bloco (somando os dias). */
/** Quanto tempo por semana vai para cada projeto (ou área, nos blocos sem projeto). */
function TempoSemana({ dias }) {
  const { um, mudar } = useStore()
  const [corDe, setCorDe] = useState(null)
  const tot = {}
  for (const d of ORDEM_DIAS) for (const b of (dias || {})[String(d)] || []) {
    const p = b.projetoId ? um('projeto', b.projetoId) : null
    const k = p ? 'p:' + p.id : 'a:' + (b.area || 'pausa')
    const nome = p ? p.nome : b.area === 'rotina' ? 'Refeições e rotina' : b.area ? (AREAS[b.area] || 'Geral') : 'Pausas e descanso'
    if (!tot[k]) tot[k] = { k, nome, min: 0, b, projeto: !!p }
    tot[k].min += b.fim - b.inicio
  }
  const itens = Object.values(tot).sort((a, b) => (b.projeto - a.projeto) || (b.min - a.min))
  if (!itens.length) return null
  const total = itens.reduce((n, x) => n + x.min, 0)
  return (
    <div className="tsem">
      <div className="row-actions" style={{ justifyContent: 'space-between' }}><span className="eyebrow">Tempo por semana</span><span className="small muted num">total {fmtMin(total)}</span></div>
      <ul>{itens.map((x) => (
        <li key={x.k} className={`a-${x.b.area || 'neutro'} ${x.projeto ? 'proj' : 'sem-projeto sem-p'}`} style={corBloco(x.b, um)} onClick={x.projeto ? () => setCorDe(x.k.slice(2)) : undefined} title={x.projeto ? 'Trocar a cor do projeto' : undefined}>
          <i className="dot" /><span className="n">{x.nome}</span>
          {!x.projeto && <span className="small muted">sem projeto</span>}<b className="num">{fmtMin(x.min)}</b>
        </li>))}</ul>
      <p className="small muted" style={{ margin: '6px 0 0' }}>Toque num projeto para trocar a cor dele.</p>
      {corDe && um('projeto', corDe) && (
        <Sheet titulo={'Cor de ' + um('projeto', corDe).nome} onFechar={() => setCorDe(null)}>
          <SeletorCor valor={um('projeto', corDe).cor || ''} onChange={(v) => { mudar('projeto', corDe, { cor: v }); setCorDe(null) }} />
          <p className="small muted">A cor vale para os blocos e as tarefas deste projeto em todo o app.</p>
        </Sheet>
      )}
    </div>
  )
}

export default function Padroes({ onMapa, ir }) {
  const { lista, criar, lote } = useStore()
  const [editar, setEditar] = useState(null)
  const [diaIni, setDiaIni] = useState('todos')
  const [incluir, setIncluir] = useState(false)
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
            <GradeDRD dias={p.dias || {}} onDia={(d) => { setDiaIni(d); setIncluir(false); setEditar(p.id) }} />
            <TempoSemana dias={p.dias || {}} />
            <div className="row-actions">
              <button className="btn sm pri" onClick={() => { setDiaIni('todos'); setIncluir(true); setEditar(p.id) }}><Ico n="plus" /> Incluir bloco</button>
              <button className="btn sm" onClick={() => { setDiaIni('todos'); setIncluir(false); setEditar(p.id) }}><Ico n="pen" /> Editar blocos</button>
              <button className="btn sm" onClick={() => duplicar(p)}>Duplicar</button>
            </div>
          </div>
        ))}
        {!padroes.length && <div className="vazio">Nenhum DRD ainda.<button className="btn sm pri" onClick={() => setEditar(criar('padrao', { nome: 'Rotina normal', principal: true, dias: {} }))}><Ico n="plus" /> Criar DRD</button></div>}
      </div>
      {editar && <EditarPadrao id={editar} diaInicial={diaIni} incluir={incluir} onFechar={() => setEditar(null)} />}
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

function EditarPadrao({ id, onFechar, diaInicial = 'todos', incluir = false }) {
  const { um, mudar, remover, lista } = useStore()
  const p = um('padrao', id)
  const [nome, setNome] = useState(p ? p.nome : '')
  const novoItem = (lista, dia) => {
    const vis = lista.filter((b) => dia === 'todos' || b.dias.includes(dia)).sort((a, b) => a.inicio - b.inicio)
    const ini = Math.min(vis.length ? vis[vis.length - 1].fim : 540, 1380)
    return { _k: novoId(), _novo: true, nome: '', area: 'neutro', inicio: ini, fim: Math.min(ini + 60, 1439), dias: dia === 'todos' ? [1, 2, 3, 4, 5] : [dia] }
  }
  const [blocos, setBlocos] = useState(() => { const l = p ? paraLista(p) : []; return incluir ? [...l, novoItem(l, diaInicial)] : l })
  const [ver, setVer] = useState(diaInicial)
  const [modo, setModo] = useState('lista')
  const [conf, setConf] = useState(false)
  const rolou = useRef(null)
  useEffect(() => {
    const n = blocos.find((b) => b._novo)
    if (n && rolou.current !== n._k) {
      rolou.current = n._k
      setTimeout(() => { const el = document.querySelector('.pbrow.novo'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 80)
    }
  }, [blocos])
  if (!p) return null
  const muda = (k, campo, v) => setBlocos((l) => l.map((b) => (b._k === k ? { ...b, [campo]: v } : b)))
  const alternaDia = (k, d) => setBlocos((l) => l.map((b) => (b._k === k ? { ...b, dias: b.dias.includes(d) ? b.dias.filter((x) => x !== d) : [...b.dias, d] } : b)))
  const visiveis = blocos.filter((b) => ver === 'todos' || b.dias.includes(ver)).sort((a, b) => a.inicio - b.inicio)
  function novo() {
    setModo('lista')
    setBlocos((l) => [...l.map((x) => ({ ...x, _novo: false })), novoItem(l, ver)])
  }
  function salvar() {
    const limpos = blocos.map(({ _k, _novo, ...b }) => ({ ...b, nome: (b.nome || '').trim() || 'Bloco', fim: Math.max(b.fim, b.inicio + 15), dias: ORDEM_DIAS.filter((d) => b.dias.includes(d)) }))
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
      <div className="toolbar" style={{ marginTop: 0, justifyContent: 'space-between' }}><Seg itens={[['lista', 'Lista'], ['semana', 'Semana completa']]} valor={modo} onChange={setModo} />
        <button className="btn sm pri" onClick={novo}><Ico n="plus" /> Incluir bloco</button></div>
      {modo === 'semana' ? (
        <>
          <GradeDRD dias={Object.fromEntries(ORDEM_DIAS.map((d) => [String(d), blocos.filter((b) => b.dias.includes(d))]))} onDia={(d) => { setVer(d); setModo('lista') }} />
          <p className="small muted">Toque num dia para editar os blocos dele.</p>
        </>
      ) : <>
      <div className="field"><label>Mostrar</label>
        <div className="chips">
          <button className="chip" aria-pressed={ver === 'todos'} onClick={() => setVer('todos')}>Todos os blocos <span className="small muted">{blocos.length}</span></button>
          {ORDEM_DIAS.map((d) => <button key={d} className="chip" aria-pressed={ver === d} onClick={() => setVer(d)}>{DSEM3[d]} <span className="small muted">{contar(d)}</span></button>)}
        </div>
      </div>
      <h2>{ver === 'todos' ? 'Blocos' : 'Blocos de ' + DSEM3[ver].toLowerCase()}</h2>
      <div className="pblocos">
        {visiveis.map((b) => (
          <div key={b._k} className={`pbrow a-${b.area || 'neutro'} ${b.projetoId ? '' : 'sem-projeto'} ${b._novo ? 'novo' : ''}`} style={corBloco(b, um)}>
            <input type="text" value={b.nome} onChange={(e) => muda(b._k, 'nome', e.target.value)} aria-label="Nome do bloco" className="pb-nome" placeholder="Nome do bloco (ex.: Pilates)"
              autoFocus={!!b._novo} />
            <OpcoesBloco valor={valorBloco(b)} onChange={(v) => setBlocos((l) => l.map((x) => (x._k === b._k ? { ...x, ...lerValorBloco(v, um, x.nome) } : x)))} />
            <input type="time" value={hhmm(b.inicio)} onChange={(e) => muda(b._k, 'inicio', paraMin(e.target.value))} aria-label="Início" />
            <input type="time" value={hhmm(b.fim)} onChange={(e) => muda(b._k, 'fim', paraMin(e.target.value))} aria-label="Fim" />
            <button className="iconbtn" onClick={() => setBlocos((l) => l.filter((x) => x._k !== b._k))} aria-label="Remover bloco"><Ico n="trash" s={16} /></button>
            <span className="pb-tempo num">{fmtMin(Math.max(0, b.fim - b.inicio)) || '0 min'} por dia{b.dias.length ? ` · ${b.dias.length} dia${b.dias.length > 1 ? 's' : ''} = ${fmtMin(Math.max(0, b.fim - b.inicio) * b.dias.length)} na semana` : ' · nenhum dia marcado'}</span>
            <div className="pb-pomo">
              <label className="chk-sm"><input type="checkbox" checked={usaPomodoro(b)} onChange={(e) => muda(b._k, 'pomodoro', e.target.checked)} /> Pomodoros {RITMO.trab}/{RITMO.pausa}</label>
              {usaPomodoro(b) && <span className="num">{pomodorosDoBloco(b).length} pomodoro{pomodorosDoBloco(b).length === 1 ? '' : 's'}{sobraPomodoros(b) > 0 ? ` + ${fmtMin(sobraPomodoros(b))} livres` : ''}</span>}
              {usaPomodoro(b) && fimAjustado(b) !== b.fim && fimAjustado(b) < 24 * 60 && <button type="button" className="tlink" style={{ textDecoration: 'underline' }} onClick={() => muda(b._k, 'fim', fimAjustado(b))}>Ajustar fim para {hhmm(fimAjustado(b))}</button>}
            </div>
            <div className="pb-dias" role="group" aria-label="Dias em que este bloco vale">
              {ORDEM_DIAS.map((d) => <button key={d} type="button" className="pb-dia" aria-pressed={b.dias.includes(d)} onClick={() => alternaDia(b._k, d)}>{DSEM3[d]}</button>)}
            </div>
          </div>
        ))}
        {!visiveis.length && <p className="small muted">{ver === 'todos' ? 'Nenhum bloco ainda.' : 'Nenhum bloco neste dia (dia livre).'}</p>}
      </div>
      <div className="row-actions" style={{ marginTop: 10 }}><button className="btn sm" onClick={novo}><Ico n="plus" /> Bloco</button>
        <span className="small muted">Marque em cada bloco os dias em que ele acontece.</span></div>
      </>}
      <div className="navrow">
        {lista('padrao').length > 1 ? <button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir DRD</button> : <span />}
        <button className="btn pri" onClick={salvar}>Salvar</button>
      </div>
    </Sheet>
  )
}
