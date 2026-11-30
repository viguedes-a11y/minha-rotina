// Meu dia em foco: números do dia, pomodoros 30/10 dentro dos blocos do DRD (cada um com a sua
// tarefa e a sua pausa), últimas sessões, para onde foi o tempo, a semana e os próximos 6 dias.
import { useState } from 'react'
import { useStore } from '../store'
import { acoes, pausaPreferida } from '../timer'
import { usePausasDoDia } from './Pausas'
import { EditarRecado, LinhaRecado, recadosDoDia } from '../recados'
import { EditarTarefa, Ico, Seg, Sheet, TaskRow, corBloco, corVars, nomeCurto } from '../ui'
import { DSEM, DSEM3, RITMO, addD, curto, feitaEm, fmtMin, hhmm, hoje, idsDoProjeto, minutosAgora, novoId, pomodorosDoBloco, porPrio, segunda, somaEstimativa, tarefaNoProjeto, tarefasDoDia } from '../util'

const inicioSessao = (s) => { if (!s.criadoEm) return null; const d = new Date(s.criadoEm); return d.getHours() * 60 + d.getMinutes() - (+s.min || 0) }
const somaMin = (ss) => ss.reduce((n, s) => n + (+s.min || 0), 0)

/** Pomodoros de um dia, com a tarefa e a pausa escolhidas em cada um. */
export function usePomodorosDoDia(data) {
  const { lista } = useStore()
  const tarefas = lista('tarefa')
  const pausas = lista('pausa')
  const blocos = lista('bloco').filter((b) => b.data === data).sort((a, b) => a.inicio - b.inicio)
  const slots = []
  for (const b of blocos) for (const slot of pomodorosDoBloco(b)) {
    const p = (b.pomos || {})[slot.i] || {}
    slots.push({ b, slot, feito: !!p.feito, tarefa: p.tarefaId ? tarefas.find((t) => t.id === p.tarefaId) || null : null, pausa: p.pausaId ? pausas.find((x) => x.id === p.pausaId) || null : null })
  }
  return { blocos, slots }
}

/** O pomodoro de agora (ou a pausa dele, ou o próximo do dia). */
export function pomodoroAgora(slots) {
  const m = minutosAgora()
  const foco = slots.find((s) => s.slot.inicio <= m && m < s.slot.fim && !s.feito)
  if (foco) return foco
  const pausa = slots.find((s) => s.slot.fim <= m && m < s.slot.pausaFim)
  if (pausa) return { ...pausa, pausaAgora: true }
  const prox = slots.find((s) => s.slot.inicio > m && !s.feito)
  return prox ? { ...prox, proximo: true } : null
}

/* ---------------- números do dia ---------------- */
export function Numeros({ data }) {
  const { lista } = useStore()
  const sess = lista('sessao')
  const { slots } = usePomodorosDoDia(data)
  const doDia = sess.filter((s) => s.data === data)
  const foco = somaMin(doDia)
  const ontem = somaMin(sess.filter((s) => s.data === addD(data, -1)))
  const meta = slots.length
  const feitos = Math.max(slots.filter((s) => s.feito).length, Math.floor(foco / RITMO.trab))
  const ts = tarefasDoDia(lista('tarefa'), data).filter((t) => !t.recorrencia)
  const feitas = ts.filter((t) => feitaEm(t, data)).length
  const plan = somaEstimativa(ts)
  // Melhor horário: janela de 2 horas com mais foco nos últimos 30 dias.
  const porHora = Array(24).fill(0)
  for (const s of sess) {
    if (s.origem !== 'foco' || !s.data || s.data < addD(data, -30) || s.data > data) continue
    const i = inicioSessao(s)
    if (i == null) continue
    for (let m = Math.max(0, i); m < i + (+s.min || 0) && m < 1440; m++) porHora[Math.floor(m / 60)]++
  }
  let melhor = -1, mv = 0
  for (let h = 0; h < 23; h++) if (porHora[h] + porHora[h + 1] > mv) { mv = porHora[h] + porHora[h + 1]; melhor = h }
  const dif = foco - ontem
  const itens = [
    [meta ? `${feitos} de ${meta}` : String(feitos), 'pomodoros', meta ? 'planejados no DRD' : `ritmo ${RITMO.trab}/${RITMO.pausa}`],
    [fmtMin(foco) || '0 min', 'de foco', dif ? `${dif > 0 ? '+' : '−'}${fmtMin(Math.abs(dif))} vs. ontem` : 'igual a ontem'],
    [`${feitas} de ${ts.length}`, 'tarefas feitas', ts.length ? `${Math.round((feitas / ts.length) * 100)}% do dia` : 'nada planejado'],
    [`${fmtMin(plan) || '0'} → ${fmtMin(foco) || '0'}`, 'planejado vs. real', plan ? `${Math.round((foco / plan) * 100)}% do plano` : 'sem estimativas'],
    [melhor >= 0 ? `${melhor}h–${melhor + 2}h` : '—', 'melhor horário', melhor >= 0 ? 'mais foco (30 dias)' : 'aparece com o uso'],
  ]
  return (
    <div className="md-nums">
      {itens.map(([v, l, s]) => <div key={l} className="md-num"><b className="num">{v}</b><span>{l}</span><i>{s}</i></div>)}
    </div>
  )
}

/* ---------------- pomodoros do dia ---------------- */
export function ListaPomodoros({ data, onAbrir, onEditarBloco, onAplicar, padroes }) {
  const { um, mudar } = useStore()
  const { blocos, slots } = usePomodorosDoDia(data)
  const ehHoje = data === hoje()
  const ag = ehHoje ? pomodoroAgora(slots) : null
  const marcar = (s) => { const pm = s.b.pomos || {}; mudar('bloco', s.b.id, { pomos: { ...pm, [s.slot.i]: { ...(pm[s.slot.i] || {}), feito: !s.feito } } }) }
  if (!blocos.length) return (
    <div className="vazio">
      Nenhum bloco neste dia. Aplique um DRD para ter os pomodoros {RITMO.trab}/{RITMO.pausa}.
      <div className="row-actions" style={{ justifyContent: 'center' }}>
        {padroes.map((p) => <button key={p.id} className="btn sm pri" onClick={() => onAplicar(p)}>Usar “{p.nome}”</button>)}
        <a className="btn sm" href="#padroes">Editar DRD</a>
      </div>
    </div>
  )
  return (
    <div className="pm-lista">
      {blocos.map((b) => {
        const ps = slots.filter((s) => s.b.id === b.id)
        return (
          <div key={b.id} className={`pm-bloco a-${b.area || 'neutro'} ${b.projetoId ? '' : 'sem-projeto'}`} style={corBloco(b, um)}>
            <div className={'pm-cab' + (!ps.length && b.feito ? ' feito' : '')}>
              {ps.length ? <span className="pm-cor" /> : <button className={'pm-chk' + (b.feito ? ' on' : '')} onClick={() => mudar('bloco', b.id, { feito: !b.feito })} aria-label={`${b.nome}: ${b.feito ? 'feito' : 'marcar como feito'}`}>{b.feito && <Ico n="check" s={11} />}</button>}
              <b>{b.nome}</b>
              <span className="num small muted">{hhmm(b.inicio)}–{hhmm(b.fim)}</span>
              {ps.length > 0 && <span className="small muted" style={{ marginLeft: 'auto' }}>{ps.filter((s) => s.feito).length}/{ps.length}</span>}
              <button className="iconbtn" style={{ width: 26, height: 26, marginLeft: ps.length ? 0 : 'auto' }} onClick={() => onEditarBloco(b.id)} aria-label={'Editar bloco ' + b.nome}><Ico n="pen" s={12} /></button>
            </div>
            {b.area === 'recados' && <RecadosNoBloco data={data} />}
            {ps.map((s) => {
              const agora = ag && ag.b.id === b.id && ag.slot.i === s.slot.i
              return (
                <div key={s.slot.i} className={'pm-slot' + (s.feito ? ' feito' : '') + (agora && !ag.proximo ? ' agora' : '')}>
                  <button className={'pm-chk' + (s.feito ? ' on' : '')} onClick={() => marcar(s)} aria-label={`Pomodoro ${s.slot.i + 1} ${s.feito ? 'feito' : 'não feito'}`}>{s.feito && <Ico n="check" s={11} />}</button>
                  <button className="pm-main" onClick={() => onAbrir(s)} aria-label={`Pomodoro ${s.slot.i + 1}, ${hhmm(s.slot.inicio)}: ${s.tarefa ? s.tarefa.titulo : 'escolher tarefa'}`}>
                    <span className="num pm-h">{hhmm(s.slot.inicio)}</span>
                    <span className="pm-t">{s.tarefa ? s.tarefa.titulo : <i>escolher tarefa</i>}</span>
                    {agora && <span className="pm-agora">{ag.pausaAgora ? 'pausa' : ag.proximo ? 'próximo' : 'agora'}</span>}
                    <span className="pm-p">{s.slot.pausaFim > s.slot.fim ? `${hhmm(s.slot.fim)} · ${s.pausa ? s.pausa.nome : `pausa ${s.slot.pausaFim - s.slot.fim} min`}` : 'fim do bloco'}</span>
                  </button>
                </div>
              )
            })}
          </div>
        )
      })}
      <p className="small muted" style={{ margin: '4px 0 0' }}>Blocos ligados a projeto viram pomodoros de {RITMO.trab} + {RITMO.pausa} min. Toque num pomodoro para escolher a tarefa e a pausa; no lápis, ligue ou desligue os pomodoros do bloco.</p>
    </div>
  )
}

/** Escolher a tarefa e a pausa de um pomodoro. */
export function EditarPomodoro({ s, onFechar }) {
  const { lista, um, lote, criar, toast } = useStore()
  const b = um('bloco', s.b.id) || s.b
  const i = s.slot.i
  const pm = (b.pomos || {})[i] || {}
  const tarefas = lista('tarefa')
  const projetos = lista('projeto')
  const P = usePausasDoDia(b.data)
  const [nova, setNova] = useState('')
  const ehHoje = b.data === hoje()
  const aberta = (t) => t && !t.feita && !t.recorrencia && !t.entrada
  const doBloco = (b.tarefas || []).map((id) => tarefas.find((t) => t.id === id)).filter(aberta)
  const ids = b.projetoId ? idsDoProjeto(projetos, b.projetoId) : null
  const doProjeto = ids ? tarefas.filter((t) => aberta(t) && tarefaNoProjeto(t, ids) && !doBloco.includes(t)).sort(porPrio).slice(0, 15) : []
  const doDia = tarefasDoDia(tarefas, b.data).filter((t) => aberta(t) && !doBloco.includes(t) && !doProjeto.includes(t))
  const atual = pm.tarefaId ? tarefas.find((t) => t.id === pm.tarefaId) : null
  const projeto = b.projetoId ? um('projeto', b.projetoId) : null

  function gravar(patch, t) {
    const dados = { pomos: { ...(b.pomos || {}), [i]: { ...pm, ...patch } } }
    const ops = []
    if (t && !(b.tarefas || []).includes(t.id)) dados.tarefas = [...(b.tarefas || []), t.id]
    ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados })
    if (t && !t.recorrencia && t.data !== b.data) ops.push({ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data: b.data, semana: null, entrada: false } })
    lote(ops)
  }
  const escolher = (t) => gravar({ tarefaId: t && pm.tarefaId !== t.id ? t.id : '' }, t && pm.tarefaId !== t.id ? t : null)
  function criarTarefa(e) {
    e.preventDefault()
    const titulo = nova.trim()
    if (!titulo) return
    const id = novoId()
    const t = { id, titulo, projetoId: b.projetoId || '', area: (projeto && projeto.area) || 'vida', estimativa: RITMO.trab, data: b.data, semana: null, feita: false, prioridade: false, criadoEm: new Date().toISOString() }
    lote([{ op: 'criar', tipo: 'tarefa', id, dados: t }, { op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: [...(b.tarefas || []), id], pomos: { ...(b.pomos || {}), [i]: { ...pm, tarefaId: id } } } }])
    setNova('')
    toast('Tarefa criada neste pomodoro')
  }
  function escolherPausa(id) {
    gravar({ pausaId: pm.pausaId === id ? '' : id })
    if (id && pm.pausaId !== id) P.escolher(id)
  }
  const opcao = (t) => (
    <button key={t.id} type="button" className="pm-opt" aria-pressed={pm.tarefaId === t.id} onClick={() => escolher(t)}>
      <span>{t.prioridade ? '★ ' : ''}{t.titulo}</span>{t.estimativa > 0 && <span className="small muted">{fmtMin(t.estimativa)}</span>}
    </button>
  )
  return (
    <Sheet titulo={`Pomodoro ${i + 1} · ${hhmm(s.slot.inicio)}–${hhmm(s.slot.fim)}`} onFechar={onFechar}>
      <p className="small muted" style={{ marginTop: -6 }}>{b.nome} · {DSEM3[new Date(b.data + 'T12:00').getDay()]} {curto(b.data)}{s.slot.pausaFim > s.slot.fim ? ` · pausa até ${hhmm(s.slot.pausaFim)}` : ''}</p>
      <h2 style={{ marginTop: 14 }}>O que vou fazer</h2>
      <div className="pm-opts">
        {doBloco.length > 0 && <><span className="sub">Tarefas deste bloco</span>{doBloco.map(opcao)}</>}
        {doProjeto.length > 0 && <><span className="sub">Do projeto {nomeCurto(projeto)}</span>{doProjeto.map(opcao)}</>}
        {doDia.length > 0 && <><span className="sub">Outras tarefas do dia</span>{doDia.map(opcao)}</>}
        {atual && !doBloco.includes(atual) && !doProjeto.includes(atual) && !doDia.includes(atual) && opcao(atual)}
        {!doBloco.length && !doProjeto.length && !doDia.length && !atual && <span className="small muted">Nenhuma tarefa aberta. Escreva uma abaixo.</span>}
      </div>
      <form className="inline" style={{ display: 'flex', gap: 8, marginTop: 8 }} onSubmit={criarTarefa}>
        <input type="text" value={nova} onChange={(e) => setNova(e.target.value)} placeholder={'Nova tarefa' + (projeto ? ' em ' + nomeCurto(projeto) : '')} aria-label="Nova tarefa para este pomodoro" />
        <button className="btn sm" type="submit"><Ico n="plus" /> Criar</button>
      </form>
      {s.slot.pausaFim > s.slot.fim && <>
        <h2>Tarefa de {s.slot.pausaFim - s.slot.fim} min depois</h2>
        {P.itens.length ? <div className="chips">{P.itens.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={pm.pausaId === x.id} onClick={() => escolherPausa(x.id)}>{x.nome}</button>)}</div>
          : <p className="small muted">Sua lista de tarefas de 10 min está vazia. <a href="#pausas">Montar a lista</a>.</p>}
      </>}
      <div className="navrow">
        <button className="btn" onClick={() => { gravar({ feito: !pm.feito }); onFechar() }}><Ico n="check" s={13} /> {pm.feito ? 'Desmarcar feito' : 'Marcar como feito'}</button>
        {ehHoje && !pm.feito && <button className="btn pri" onClick={() => { acoes.focar(atual && !atual.feita ? atual : null, RITMO.trab, pausaPreferida(), { blocoId: b.id, i }); onFechar(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Ico n="play" /> Começar agora</button>}
      </div>
    </Sheet>
  )
}

/* ---------------- sessões, tempo, semana ---------------- */
export function UltimasSessoes({ data }) {
  const { lista } = useStore()
  const tarefas = lista('tarefa')
  const ss = lista('sessao').filter((s) => s.data === data).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || '')).slice(0, 6)
  return (
    <>
      <h2>Últimas sessões</h2>
      {ss.length ? (
        <ul className="log md-sess">{ss.map((s) => { const i = inicioSessao(s); const t = tarefas.find((x) => x.id === s.tarefaId); return (
          <li key={s.id}><span className="num small muted">{i != null && s.origem === 'foco' ? hhmm(Math.max(0, i)) : '—'}</span><span className="n">{t ? t.titulo : s.nota || 'Foco'}</span><span className="num small muted">{fmtMin(s.min)}</span></li>) })}</ul>
      ) : <p className="small muted">Nenhuma sessão ainda{data === hoje() ? ' hoje' : ''}. Os pomodoros terminados aparecem aqui.</p>}
    </>
  )
}

/** Projeto principal (sobe pelos subprojetos). */
const raiz = (projetos, id) => { let p = projetos.find((x) => x.id === id); let n = 0; while (p && p.paiId && n++ < 10) p = projetos.find((x) => x.id === p.paiId) || p; return p }

export function OndeFoi({ data }) {
  const { lista } = useStore()
  const [quando, setQuando] = useState('dia')
  const projetos = lista('projeto')
  const seg = segunda(data)
  const ss = lista('sessao').filter((s) => (quando === 'dia' ? s.data === data : s.data >= seg && s.data <= addD(seg, 6)))
  const grupos = {}
  for (const s of ss) {
    const p = s.projetoId ? raiz(projetos, s.projetoId) : null
    const k = p ? p.id : ''
    grupos[k] = grupos[k] || { nome: p ? nomeCurto(p) : 'Sem projeto', cor: p && p.cor, min: 0 }
    grupos[k].min += +s.min || 0
  }
  const gs = Object.values(grupos).sort((a, b) => b.min - a.min)
  const max = Math.max(1, ...gs.map((g) => g.min))
  return (
    <>
      <h2>Onde foi seu tempo <span className="aux"><Seg itens={[['dia', 'Dia'], ['semana', 'Semana']]} valor={quando} onChange={setQuando} /></span></h2>
      {gs.length ? (
        <ul className="md-barras">{gs.map((g) => (
          <li key={g.nome} style={corVars(g.cor)}><span className="n">{g.nome}</span><span className="tr"><i style={{ width: (g.min / max) * 100 + '%' }} /></span><span className="num small">{fmtMin(g.min)}</span></li>))}</ul>
      ) : <p className="small muted">Ainda sem tempo registrado {quando === 'dia' ? 'neste dia' : 'nesta semana'}.</p>}
    </>
  )
}

export function SemanaFoco({ data }) {
  const { lista } = useStore()
  const sess = lista('sessao')
  const seg = segunda(data)
  const dias = Array.from({ length: 7 }, (_, i) => addD(seg, i))
  const mins = dias.map((d) => somaMin(sess.filter((s) => s.data === d)))
  const total = mins.reduce((a, b) => a + b, 0)
  const max = Math.max(60, ...mins)
  // Sequência: dias seguidos com foco até hoje (ou até ontem, se hoje ainda não teve).
  const comFoco = new Set(sess.filter((s) => +s.min > 0).map((s) => s.data))
  let d = comFoco.has(hoje()) ? hoje() : addD(hoje(), -1), seq = 0
  while (comFoco.has(d) && seq < 400) { seq++; d = addD(d, -1) }
  return (
    <>
      <h2>Semana <span className="aux">{Math.floor(total / RITMO.trab)} pomodoros · {fmtMin(total) || '0 min'}</span></h2>
      <div className="md-semana">{dias.map((d, i) => (
        <div key={d} className={'md-dia' + (d === hoje() ? ' hoje' : '') + (d === data ? ' sel' : '')} title={`${curto(d)}: ${fmtMin(mins[i]) || '0 min'}`}>
          <span className="md-col-b"><i style={{ height: Math.max(mins[i] ? 6 : 2, (mins[i] / max) * 100) + '%' }} /></span>
          <span className="small">{DSEM3[new Date(d + 'T12:00').getDay()].toLowerCase()}</span>
          <span className="num small muted">{mins[i] ? (mins[i] < 60 ? mins[i] + 'm' : (Math.round(mins[i] / 6) / 10).toLocaleString('pt-BR') + 'h') : '·'}</span>
        </div>))}</div>
      <p className="small muted" style={{ margin: '8px 0 0' }}>Sequência: <b style={{ fontWeight: 600, color: 'var(--ink)' }}>{seq} dia{seq === 1 ? '' : 's'}</b> com foco</p>
    </>
  )
}

/** Visão geral dos próximos 6 dias: prioridades, tarefas, tempo e pomodoros planejados. */
export function ProximosDias({ onDia }) {
  const { lista } = useStore()
  const [aberto, setAberto] = useState(null)
  const tarefas = lista('tarefa')
  const blocos = lista('bloco')
  const dias = Array.from({ length: 6 }, (_, i) => addD(hoje(), i + 1))
  return (
    <>
      <h2>Próximos 6 dias</h2>
      <div className="md-prox">{dias.map((d) => {
        const ts = tarefasDoDia(tarefas, d).filter((t) => !t.recorrencia).sort((a, b) => Number(!!b.prioridade) - Number(!!a.prioridade))
        const pomos = blocos.filter((b) => b.data === d).reduce((n, b) => n + pomodorosDoBloco(b).length, 0)
        const min = somaEstimativa(ts)
        return (
          <button key={d} className="md-pd" onClick={() => setAberto(d)}>
            <span className="md-pd-d"><b>{DSEM3[new Date(d + 'T12:00').getDay()]}</b><span className="num">{new Date(d + 'T12:00').getDate()}</span></span>
            <span className="md-pd-c">
              {ts.length ? ts.slice(0, 3).map((t) => <span key={t.id} className={'md-pd-t' + (t.prioridade ? ' pri' : '')}>{t.prioridade ? '★ ' : ''}{t.titulo}</span>) : <span className="small muted">Nada planejado</span>}
              {ts.length > 3 && <span className="small muted">+ {ts.length - 3} tarefa{ts.length - 3 > 1 ? 's' : ''}</span>}
              {(min > 0 || pomos > 0) && <span className="small muted">{[min ? fmtMin(min) + ' planejados' : '', pomos ? pomos + ' pomodoros' : ''].filter(Boolean).join(' · ')}</span>}
            </span>
          </button>
        )
      })}</div>
      {aberto && <DiaJanela d={aberto} onFechar={() => setAberto(null)} onVerDia={() => { setAberto(null); onDia(aberto) }} />}
    </>
  )
}

/** Bolinhas de pomodoro de uma tarefa: estimativa em pomodoros de 30 min, cheias pelo tempo já feito. */
export function PontosTarefa({ t }) {
  const n = Math.min(8, Math.ceil((+t.estimativa || 0) / RITMO.trab))
  if (!n) return null
  const f = Math.min(n, Math.floor((+t.tempoGasto || 0) / RITMO.trab))
  return <span className="pdots" title={`${f} de ${n} pomodoros`} aria-label={`${f} de ${n} pomodoros`}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < f ? 'on' : ''} />)}</span>
}

/** Dentro de um bloco “Recados”: os recados do dia para ir riscando. */
function RecadosNoBloco({ data }) {
  const { lista } = useStore()
  const [abrir, setAbrir] = useState(null)
  const todos = lista('recado')
  const rs = recadosDoDia(todos, data)
  const semDia = todos.filter((r) => !r.feito && !r.data).length
  return (
    <>
      {rs.length ? <ul className="recados pm-recados">{rs.map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setAbrir} semData={r.data === data} />)}</ul>
        : <p className="small muted" style={{ margin: '6px 0 2px' }}>Nenhum recado para este dia.</p>}
      {semDia > 0 && <a className="small" href="#recados">+ {semDia} recado{semDia > 1 ? 's' : ''} sem dia ›</a>}
      {abrir && <EditarRecado r={abrir} onFechar={() => setAbrir(null)} />}
    </>
  )
}

/** Janela de um dia: tarefas (tocar abre para editar) e recados; atalho para abrir o dia inteiro. */
function DiaJanela({ d, onFechar, onVerDia }) {
  const { lista } = useStore()
  const [editar, setEditar] = useState(null)
  const [recado, setRecado] = useState(null)
  const ts = tarefasDoDia(lista('tarefa'), d).sort((a, b) => Number(!!b.prioridade) - Number(!!a.prioridade))
  const rs = lista('recado').filter((r) => !r.feito && r.data === d)
  const nome = `${DSEM[new Date(d + 'T12:00').getDay()]}, ${curto(d)}`
  if (editar) return <EditarTarefa t={editar} onFechar={() => setEditar(null)} />
  if (recado) return <EditarRecado r={recado} onFechar={() => setRecado(null)} />
  return (
    <Sheet titulo={nome} onFechar={onFechar}>
      <h2 style={{ marginTop: 0 }}>Tarefas <span className="aux">{ts.length}</span></h2>
      {ts.length ? <div className="listcard"><ul className="tasks">{ts.map((t) => <TaskRow key={t.id} t={t} data={d} onAbrir={setEditar} />)}</ul></div>
        : <p className="small muted">Nenhuma tarefa neste dia.</p>}
      {rs.length > 0 && <>
        <h2>Recados <span className="aux">{rs.length}</span></h2>
        <div className="listcard"><ul className="recados">{rs.map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setRecado} semData />)}</ul></div>
      </>}
      <div className="navrow"><span /><button className="btn pri" onClick={onVerDia}>Ver o dia inteiro</button></div>
    </Sheet>
  )
}
