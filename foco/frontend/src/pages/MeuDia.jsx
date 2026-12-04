// Meu dia em foco: números do dia, pomodoros 30/10 dentro dos blocos do DRD (cada um com a sua
// tarefa e a sua pausa), últimas sessões, para onde foi o tempo, a semana e os próximos 6 dias.
import { Fragment, useState } from 'react'
import { useStore } from '../store'
import { acoes, pausaPreferida } from '../timer'
import { BotaoFocar } from '../foco'
import { EditarSessao } from '../sessoes'
import { usePausasDoDia } from './Pausas'
import { EditarRecado, LinhaRecado, recadosDoDia } from '../recados'
import { CompromissosDoDia } from '../compromissos'
import { ContasDoDia } from '../contas'
import { ColocarNoDia, Confirmar, EditarTarefa, NovaTarefa, opsTirarDosBlocos, FotoRapida, Ico, OpcoesProjeto, Seg, Sheet, TaskRow, corBloco, corVars, nomeCurto, useTarefa, SecFoto } from '../ui'
import { DSEM, DSEM3, RITMO, addD, curto, feitaEm, fmtMin, hhmm, hoje, idsDoProjeto, minutosAgora, novoId, pomodorosDoBloco, porPrio, segunda, somaEstimativa, tarefaNoProjeto, tarefasDoDia } from '../util'

const inicioSessao = (s) => { if (s.inicio != null) return s.inicio; if (!s.criadoEm) return null; const d = new Date(s.criadoEm); return d.getHours() * 60 + d.getMinutes() - (+s.min || 0) }
const somaMin = (ss) => ss.reduce((n, s) => n + (+s.min || 0), 0)

/** Marcar/desmarcar um pomodoro como feito à mão. Feito sem o timer conta 30 min nas tarefas dele
 *  (dividido entre elas); desmarcar tira essas horas. Se o timer já contou esse pomodoro, não duplica. */
export function opsPomodoroFeito(b, i, feito, lista) {
  const pm = (b.pomos || {})[i] || {}
  const ref = b.id + ':' + i
  const ops = [{ op: 'mudar', tipo: 'bloco', id: b.id, dados: { pomos: { ...(b.pomos || {}), [i]: { ...pm, feito } } } }]
  const sess = lista('sessao').filter((x) => x.pomoRef === ref)
  const tarefas = lista('tarefa')
  if (feito) {
    if (!sess.length) {
      const ts = [pm.tarefaId, ...(pm.outras || [])].filter(Boolean).map((id) => tarefas.find((t) => t.id === id)).filter(Boolean)
      const cada = ts.length ? Math.round(RITMO.trab / ts.length) : 0
      for (const t of ts) {
        ops.push({ op: 'criar', tipo: 'sessao', id: novoId(), dados: { projetoId: t.projetoId || '', tarefaId: t.id, data: b.data, min: cada, origem: 'pomodoro', pomoRef: ref, nota: '', criadoEm: new Date().toISOString() } })
        ops.push({ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { tempoGasto: (+t.tempoGasto || 0) + cada } })
      }
    }
  }
  // A tarefa fica feita quando todos os pomodoros dela neste dia estão feitos (e volta se desmarcar).
  const ids = [pm.tarefaId, ...(pm.outras || [])].filter(Boolean)
  const doDia = lista('bloco').filter((x) => x.data === b.data)
  for (const id of ids) {
    const t = tarefas.find((y) => y.id === id)
    if (!t || t.recorrencia) continue
    let total = 0, feitos = 0
    for (const x of doDia) for (const [k, v] of Object.entries(x.pomos || {})) if ([v.tarefaId, ...(v.outras || [])].includes(id)) { total++; if (x.id === b.id && +k === +i ? feito : v.feito) feitos++ }
    if (feito && total && feitos === total && !t.feita) ops.push({ op: 'mudar', tipo: 'tarefa', id, dados: { feita: true, feitaEm: new Date().toISOString(), feitaPor: 'pomodoro' } })
    if (!feito && t.feita && t.feitaPor === 'pomodoro') ops.push({ op: 'mudar', tipo: 'tarefa', id, dados: { feita: false, feitaEm: null, feitaPor: '' } })
  }
  if (!feito) {
    for (const x of sess.filter((y) => y.origem === 'pomodoro')) {
      ops.push({ op: 'remover', tipo: 'sessao', id: x.id })
      const t = tarefas.find((y) => y.id === x.tarefaId)
      if (t) ops.push({ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { tempoGasto: Math.max(0, (+t.tempoGasto || 0) - (+x.min || 0)) } })
    }
  }
  return ops
}

/** Pomodoros de um dia, com a tarefa e a pausa escolhidas em cada um. */
export function usePomodorosDoDia(data) {
  const { lista } = useStore()
  const tarefas = lista('tarefa')
  const pausas = lista('pausa')
  const blocos = lista('bloco').filter((b) => b.data === data).sort((a, b) => a.inicio - b.inicio)
  const slots = []
  for (const b of blocos.filter((x) => !x.pulado)) for (const slot of pomodorosDoBloco(b)) {
    const p = (b.pomos || {})[slot.i] || {}
    const todas = [p.tarefaId, ...(p.outras || [])].filter(Boolean).map((id) => tarefas.find((t) => t.id === id)).filter(Boolean)
    slots.push({ b, slot, feito: !!p.feito, pulado: !!p.pulado, todas, tarefa: p.tarefaId ? tarefas.find((t) => t.id === p.tarefaId) || null : null, pausa: p.pausaId ? pausas.find((x) => x.id === p.pausaId) || null : null })
  }
  // Pomodoros marcados “não fiz” aparecem riscados, mas saem das contas e do “agora”.
  return { blocos, slots: slots.filter((x) => !x.pulado), todosSlots: slots }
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
export function ListaPomodoros({ data, onAbrir, onEditarBloco, onAplicar, padroes, onAbrirTarefa, onNovoBloco }) {
  const { um, mudar, lista, lote, toast } = useStore()
  const { blocos, slots, todosSlots } = usePomodorosDoDia(data)
  const [mover, setMover] = useState(null)
  const [por, setPor] = useState(null)
  const [refazer, setRefazer] = useState(null)
  const [encaixar, setEncaixar] = useState(null)
  const [sessao, setSessao] = useState(null)
  const [novaSolta, setNovaSolta] = useState(false)
  const tarefas = lista('tarefa')
  const doDia = tarefasDoDia(tarefas, data).filter((t) => !t.recorrencia)
  const emBloco = new Set(blocos.flatMap((b) => b.tarefas || []))
  const soltasTodas = doDia.filter((t) => !emBloco.has(t.id))
  // Tarefa solta com horário (sem bloco) aparece na Agenda no horário dela; sem horário, no fim.
  const comHora = soltasTodas.filter((t) => t.hora != null && t.hora !== '').sort((a, b) => a.hora - b.hora)
  const soltas = soltasTodas.filter((t) => t.hora == null || t.hora === '')
  const fimSolta = (t) => t.hora + Math.max(10, +t.estimativa || 30)
  const linhaSolta = (t) => <div key={t.id} className="ag-solta-h" style={t.projetoId ? corBloco({ projetoId: t.projetoId }, um) : undefined}><LinhaAgenda t={t} data={data} hora={t.hora} onAbrir={onAbrirTarefa} onMover={() => setMover(t)} /></div>
  // Tarefas do bloco que não estão num pomodoro.
  // O que foi registrado (timer/cronômetro) dentro do horário de cada bloco.
  const sessoesDia = lista('sessao').filter((x) => x.data === data && x.origem === 'foco').map((x) => {
    const c = x.criadoEm ? new Date(x.criadoEm) : null
    const ini = x.inicio ?? (c ? c.getHours() * 60 + c.getMinutes() - (+x.min || 0) : null)
    const t = tarefas.find((y) => y.id === x.tarefaId); const pj = x.projetoId ? um('projeto', x.projetoId) : null
    return { id: x.id, ini, min: +x.min || 0, titulo: t ? t.titulo : 'Foco', proj: pj ? nomeCurto(pj) : '', tarefaId: x.tarefaId, ref: x.pomoRef || '' }
  }).filter((x) => x.ini != null)
  // Cada sessão aparece uma vez só: no pomodoro dela (pelo vínculo, ou pelo horário), senão no bloco.
  const refBloco = (x) => (x.ref ? x.ref.split(':')[0] : '')
  const doSlot = (b, sl) => sessoesDia.filter((x) => (x.ref ? x.ref === b.id + ':' + sl.i : x.ini >= sl.inicio - 5 && x.ini < sl.pausaFim))
  // Horário que virou de outro projeto (tarefa de outro projeto escolhida nele).
  const pjSlot = (b, s) => { const id = ((b.pomos || {})[s.slot.i] || {}).projetoId; return id && id !== b.projetoId ? um('projeto', id) : null }
  const feitoNoBloco = (b, ps) => sessoesDia.filter((x) => {
    if (x.ref) return refBloco(x) === b.id && !ps.length
    if (x.ini < b.inicio - 5 || x.ini >= b.fim) return false
    return !ps.some((s) => x.ini >= s.slot.inicio - 5 && x.ini < s.slot.pausaFim)
  }).sort((x, y) => x.ini - y.ini)
  const tarefasDe = (b, ps) => { const nosPomos = new Set(ps.flatMap((x) => (x.todas || []).map((t) => t.id))); return (b.tarefas || []).map((id) => tarefas.find((t) => t.id === id)).filter((t) => t && !nosPomos.has(t.id)) }
  function refazerPeloDRD(p) {
    const novos = ((p.dias || {})[String(new Date(data + 'T12:00').getDay())] || []).map((x) => ({ id: novoId(), nome: x.nome, area: x.area ?? null, projetoId: x.projetoId || '', ...(x.pomodoro != null ? { pomodoro: x.pomodoro } : {}), inicio: x.inicio, fim: x.fim, data, tarefas: [], feito: false }))
    // Cada tarefa volta para o novo bloco que mais se sobrepõe ao antigo.
    for (const v of blocos) for (const id of v.tarefas || []) {
      let melhor = null, mx = 0
      for (const n of novos) { const sob = Math.min(v.fim, n.fim) - Math.max(v.inicio, n.inicio); if (sob > mx || (n.nome === v.nome && sob >= 0 && !melhor)) { mx = sob; melhor = n } }
      if (melhor) melhor.tarefas.push(id)
    }
    lote([...blocos.map((x) => ({ op: 'remover', tipo: 'bloco', id: x.id })), ...novos.map(({ id, ...d }) => ({ op: 'criar', tipo: 'bloco', id, dados: d }))])
    toast('Dia atualizado pelo DRD “' + p.nome + '”')
  }
  const ehHoje = data === hoje()
  const ag = ehHoje ? pomodoroAgora(slots) : null
  const marcar = (s) => lote(opsPomodoroFeito(s.b, s.slot.i, !s.feito, lista))
  if (!blocos.length) return (
    <>
    <CompromissosDoDia data={data} />
      <ContasDoDia data={data} />
    <Atrasadas data={data} blocos={blocos} onAbrirTarefa={onAbrirTarefa} />
    {comHora.map(linhaSolta)}
    {soltas.length > 0 && (
      <div className="pm-bloco sem-projeto ag-solto" style={{ marginBottom: 12 }}>
        <div className="pm-cab"><b>{comHora.length ? 'Sem horário' : 'Tarefas do dia'}</b><span className="small muted" style={{ marginLeft: 'auto' }}>{soltas.length}</span></div>
        {soltas.map((t) => <LinhaAgenda key={t.id} t={t} data={data} onAbrir={onAbrirTarefa} onMover={() => setMover(t)} rotulo="pôr num horário" />)}
      </div>
    )}
    <div className="vazio">
      Nenhum bloco neste dia. Aplique um DRD para ter os pomodoros {RITMO.trab}/{RITMO.pausa}.
      <div className="row-actions" style={{ justifyContent: 'center' }}>
        {padroes.map((p) => <button key={p.id} className="btn sm pri" onClick={() => onAplicar(p)}>Usar “{p.nome}”</button>)}
        <button className="btn sm" onClick={onNovoBloco}><Ico n="plus" /> Bloco</button>
        <a className="btn sm" href="#padroes">Editar DRD</a>
      </div>
    </div>
    <button className="ag-novo-bloco" onClick={() => setNovaSolta(true)}><Ico n="plus" s={14} /> Tarefa solta</button>
    {mover && <MoverTarefa t={mover} blocos={blocos} onFechar={() => setMover(null)} />}
    {novaSolta && <NovaTarefa onFechar={() => setNovaSolta(false)} padrao={{ quando: data === hoje() ? 'hoje' : 'data', data }} />}
    </>
  )
  return (
    <div className="pm-lista">
      <CompromissosDoDia data={data} />
      <ContasDoDia data={data} />
      <Atrasadas data={data} blocos={blocos} onAbrirTarefa={onAbrirTarefa} />
      {blocos.map((b, bi) => {
        const ps = todosSlots.filter((s) => s.b.id === b.id)
        const psConta = ps.filter((s) => !s.pulado)
        const antes = comHora.filter((t) => t.hora < b.inicio && (bi === 0 || t.hora >= blocos[bi - 1].inicio))
        const ant0 = bi > 0 ? Math.max(...blocos.slice(0, bi).map((x) => x.fim)) : null
        const ant = ant0 != null ? Math.max(ant0, ...antes.map(fimSolta)) : null
        const livre = ant != null && b.inicio - ant >= 15 ? { de: ant, ate: b.inicio } : null
        return (
          <Fragment key={b.id}>
          {antes.map(linhaSolta)}
          {livre && <button className="ag-livre" onClick={() => setEncaixar(livre)}><span className="num">{hhmm(livre.de)}–{hhmm(livre.ate)}</span> livre · {fmtMin(livre.ate - livre.de)}<span className="ag-livre-mais"><Ico n="plus" s={12} /> encaixar</span></button>}
          {b.pulado ? (
            <div className="pm-bloco pulado" style={corBloco(b, um)}>
              <div className="pm-cab"><span className="pm-cor" /><b>{b.nome}</b><span className="num small muted">{hhmm(b.inicio)}</span>
                <span className="small muted" style={{ marginLeft: 'auto' }}>não fiz</span>
                <button className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => mudar('bloco', b.id, { pulado: false })}>desfazer</button></div>
            </div>
          ) : <>
          <div className={`pm-bloco a-${b.area || 'neutro'} ${b.projetoId ? '' : 'sem-projeto'}`} style={corBloco(b, um)}>
            <div className={'pm-cab' + (!ps.length && b.feito ? ' feito' : '')}>
              {ps.length ? <span className="pm-cor" /> : <button className={'pm-chk' + (b.feito ? ' on' : '')} onClick={() => mudar('bloco', b.id, { feito: !b.feito })} aria-label={`${b.nome}: ${b.feito ? 'feito' : 'marcar como feito'}`}>{b.feito && <Ico n="check" s={11} />}</button>}
              <b>{b.nome}</b>
              <span className="num small muted">{hhmm(b.inicio)}–{hhmm(b.fim)}</span>
              {ps.length > 0 && <span className="small muted" style={{ marginLeft: 'auto' }}>{psConta.filter((s) => s.feito).length}/{psConta.length}</span>}
              <button className="iconbtn" style={{ width: 26, height: 26, marginLeft: ps.length ? 0 : 'auto' }} onClick={() => onEditarBloco(b.id)} aria-label={'Editar bloco ' + b.nome}><Ico n="pen" s={12} /></button>
            </div>
            {b.area === 'recados' && <RecadosNoBloco data={data} />}
            {(() => {
              const fb = feitoNoBloco(b, ps); const lst = tarefasDe(b, ps)
              const minDe = (id) => fb.filter((x) => x.tarefaId === id).reduce((m, x) => m + x.min, 0)
              return <>
                {fb.filter((x) => !lst.some((t) => t.id === x.tarefaId)).map((x) => <button type="button" key={x.id} className="ag-feito" onClick={() => setSessao(x.id)} title="Corrigir esta sessão">⏱ <span className="num">{hhmm(x.ini)}</span> {x.titulo}{x.proj ? <span className="muted"> · {x.proj}</span> : null} · {fmtMin(x.min)}</button>)}
                {lst.map((t) => <LinhaAgenda key={t.id} t={t} data={data} feitoMin={minDe(t.id)} onAbrir={onAbrirTarefa} onMover={() => setMover(t)} />)}
              </>
            })()}
            <button className="ag-add" onClick={() => setPor(b)}><Ico n="plus" s={13} /> tarefa{ps.length ? ' (fora dos pomodoros)' : ''}</button>
            {ps.map((s) => {
              if (s.pulado) return (
                <div key={s.slot.i} className="pm-slot pulado">
                  <span className="pm-chk" aria-hidden="true" />
                  <div className="pm-main"><span className="num pm-h">{hhmm(s.slot.inicio)}</span>
                    <span className="pm-t"><span className="small muted">não fiz{s.todas.length ? ' · ' + s.todas.map((t) => t.titulo).join(', ') : ''}</span></span>
                    <button className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => mudar('bloco', b.id, { pomos: { ...(b.pomos || {}), [s.slot.i]: { ...((b.pomos || {})[s.slot.i] || {}), pulado: false } } })}>desfazer</button></div>
                </div>)
              const agora = ag && ag.b.id === b.id && ag.slot.i === s.slot.i
              const ses = doSlot(b, s.slot); const ids = new Set((s.todas || []).map((t) => t.id))
              const minSlot = ses.filter((x) => ids.has(x.tarefaId)).reduce((m, x) => m + x.min, 0)
              const outras = ses.filter((x) => !ids.has(x.tarefaId))
              return (
                <div key={s.slot.i} className={'pm-slot' + (s.feito ? ' feito' : '') + (agora && !ag.proximo ? ' agora' : '') + (pjSlot(b, s) ? ' outro-proj' : '')} style={pjSlot(b, s) ? corBloco({ projetoId: pjSlot(b, s).id }, um) : undefined}>
                  <button className={'pm-chk' + (s.feito ? ' on' : '')} onClick={() => marcar(s)} aria-label={`Pomodoro ${s.slot.i + 1} ${s.feito ? 'feito' : 'não feito'}`}>{s.feito && <Ico n="check" s={11} />}</button>
                  <div className="pm-main">
                    <button className="num pm-h" onClick={() => onAbrir(s)} aria-label={`Escolher tarefas do pomodoro das ${hhmm(s.slot.inicio)}`}>{hhmm(s.slot.inicio)}</button>
                    <span className="pm-t">{s.todas && s.todas.length ? s.todas.map((t) => (
                      <span key={t.id} className={'pm-t1' + (t.feita ? ' feita' : '')}>
                        <button className="pm-t1-b" onClick={() => onAbrirTarefa && onAbrirTarefa(t)} aria-label={'Abrir ' + t.titulo}>{t.titulo}</button>
                        {(t.fotos || []).length > 0 && <FotoRapida src={t.fotos[0]} n={t.fotos.length} />}
                        {ehHoje && !s.feito && !t.feita && <span className="ag-play"><BotaoFocar t={t} pomo={agora && !ag.proximo && !ag.pausaAgora ? { blocoId: b.id, i: s.slot.i, data: b.data, ini: s.slot.inicio, fim: s.slot.fim } : null} /></span>}
                      </span>)) : <button className="pm-t1-b" onClick={() => onAbrir(s)}><i>escolher tarefa</i></button>}</span>
                    <button className="iconbtn pm-ed" onClick={() => onAbrir(s)} aria-label={`Trocar ou juntar tarefas às ${hhmm(s.slot.inicio)}`} title="Trocar ou juntar tarefas"><Ico n="pen" s={12} /></button>
                    <span className="pm-p">{s.slot.pausaFim > s.slot.fim ? `${hhmm(s.slot.fim)} · ${s.pausa ? s.pausa.nome : `pausa ${s.slot.pausaFim - s.slot.fim} min`}` : 'fim do bloco'}{agora && <b className="pm-agora"> · {ag.pausaAgora ? 'pausa' : ag.proximo ? 'próximo' : 'agora'}</b>}{minSlot > 0 && <span className="pm-tempo"> · ⏱ {fmtMin(minSlot)}</span>}{pjSlot(b, s) && <span className="pm-proj"> · {nomeCurto(pjSlot(b, s))}</span>}</span>
                    {outras.map((x) => <button type="button" key={x.id} className="pm-fez" onClick={() => setSessao(x.id)} title="Corrigir esta sessão">⏱ fez {x.titulo}{x.proj ? <span className="muted"> · {x.proj}</span> : null} · {fmtMin(x.min)}</button>)}
                  </div>
                </div>
              )
            })}
          </div>
          </>}
          </Fragment>
        )
      })}
      {comHora.filter((t) => !blocos.length || t.hora >= blocos[blocos.length - 1].inicio).map(linhaSolta)}
      {blocos.length > 0 && Math.max(...blocos.map((x) => x.fim)) <= 21 * 60 && (() => { const de = Math.max(...blocos.map((x) => x.fim), ...comHora.filter((t) => t.hora >= blocos[blocos.length - 1].inicio).map(fimSolta)); return <button className="ag-livre" onClick={() => setEncaixar({ de, ate: Math.min(de + 120, 23 * 60) })}><span className="num">{hhmm(de)}</span> em diante · livre<span className="ag-livre-mais"><Ico n="plus" s={12} /> encaixar</span></button> })()}
      {soltas.length > 0 && (
        <div className="pm-bloco sem-projeto ag-solto">
          <div className="pm-cab"><b>Sem horário</b><span className="small muted" style={{ marginLeft: 'auto' }}>{soltas.length}</span></div>
          {soltas.map((t) => <LinhaAgenda key={t.id} t={t} data={data} onAbrir={onAbrirTarefa} onMover={() => setMover(t)} rotulo="pôr num horário" />)}
        </div>
      )}
      <div className="ag-novos">
        <button className="ag-novo-bloco" onClick={() => setNovaSolta(true)}><Ico n="plus" s={14} /> Tarefa solta</button>
        <button className="ag-novo-bloco" onClick={onNovoBloco}><Ico n="plus" s={14} /> Bloco</button>
      </div>
      <div className="row-actions" style={{ justifyContent: 'space-between' }}>
        <span className="small muted">Lápis do bloco: mudar nome, projeto, horário e pomodoros.</span>
        {padroes.length > 0 && <button className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => setRefazer(padroes[0])}>Atualizar pelo DRD</button>}
      </div>
      {encaixar && <Encaixar livre={encaixar} data={data} onFechar={() => setEncaixar(null)} />}
      {novaSolta && <NovaTarefa onFechar={() => setNovaSolta(false)} padrao={{ quando: data === hoje() ? 'hoje' : 'data', data }} />}
      {sessao && um('sessao', sessao) && <EditarSessao s={um('sessao', sessao)} onFechar={() => setSessao(null)} />}
      {mover && <MoverTarefa t={mover} blocos={blocos} onFechar={() => setMover(null)} />}
      {por && <PorNoBloco b={por} data={data} onFechar={() => setPor(null)} />}
      {refazer && <Confirmar texto={`Refazer os blocos deste dia pelo DRD “${refazer.nome}”? As tarefas continuam no dia e voltam para o horário que coincidir.`} sim="Atualizar" onSim={() => { refazerPeloDRD(refazer); setRefazer(null) }} onNao={() => setRefazer(null)} />}
    </div>
  )
}

/** Escolher (ou criar) a tarefa de um pomodoro. Escolher ou criar já fecha a janela. */
export function EditarPomodoro({ s, onFechar }) {
  const { lista, um, lote, toast } = useStore()
  const b = um('bloco', s.b.id) || s.b
  const i = s.slot.i
  const pm = (b.pomos || {})[i] || {}
  const tarefas = lista('tarefa')
  const projetos = lista('projeto')
  const [nova, setNova] = useState('')
  const ehHoje = b.data === hoje()
  const aberta = (t) => t && !t.feita && !t.recorrencia && !t.entrada
  const atual = pm.tarefaId ? tarefas.find((t) => t.id === pm.tarefaId) : null
  // Um horário pode ter mais de uma tarefa (ex.: levar a devolução e os pedidos no mesmo lugar).
  const noHorario = [pm.tarefaId, ...(pm.outras || [])].filter(Boolean)
  const atuais = noHorario.map((id) => tarefas.find((t) => t.id === id)).filter(Boolean)
  // Já têm horário neste dia (em qualquer bloco ou pomodoro): não aparecem para escolher.
  const alocadas = new Set()
  for (const x of lista('bloco').filter((y) => y.data === b.data)) {
    for (const id of x.tarefas || []) alocadas.add(id)
    for (const v of Object.values(x.pomos || {})) for (const id of [v.tarefaId, ...(v.outras || [])]) if (id) alocadas.add(id)
  }
  const ja = (t) => noHorario.includes(t.id) || alocadas.has(t.id)
  const emPomos = new Set(Object.values(b.pomos || {}).flatMap((v) => [v.tarefaId, ...(v.outras || [])]).filter(Boolean))
  const doBloco = (b.tarefas || []).map((id) => tarefas.find((t) => t.id === id)).filter((t) => aberta(t) && !emPomos.has(t.id) && !noHorario.includes(t.id))
  // Um projeto só: escolhe de onde vêm as tarefas e de quem é a tarefa nova (começa no projeto deste horário).
  const [verProj, setVerProj] = useState(pm.projetoId || b.projetoId || '')
  const ids = verProj ? idsDoProjeto(projetos, verProj) : null
  const doProj = (t) => (ids ? tarefaNoProjeto(t, ids) : !t.projetoId)
  // Em quais horários de hoje cada tarefa já está (uma tarefa grande pode ocupar vários pomodoros).
  const horasDe = {}
  for (const x of lista('bloco').filter((y) => y.data === b.data)) {
    const sl = pomodorosDoBloco(x)
    for (const [k, v] of Object.entries(x.pomos || {})) for (const id of [v.tarefaId, ...(v.outras || [])]) if (id) { const z = sl.find((q) => String(q.i) === String(k)); if (z) (horasDe[id] = horasDe[id] || []).push(hhmm(z.inicio)) }
  }
  const continuar = Object.keys(horasDe).filter((id) => !noHorario.includes(id)).map((id) => tarefas.find((t) => t.id === id)).filter((t) => aberta(t) && doProj(t)).sort(porPrio)
  const doProjeto = tarefas.filter((t) => aberta(t) && (!t.data || t.data === b.data) && doProj(t) && !doBloco.includes(t) && !ja(t)).sort(porPrio).slice(0, 40)

  function usar(t, nova = false) {
    const ops = []
    if (nova) ops.push({ op: 'criar', tipo: 'tarefa', id: t.id, dados: t })
    else if (!t.recorrencia && t.data !== b.data) ops.push({ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data: b.data, semana: null, entrada: false } })
    // Tarefa de outro projeto: este horário passa a ser daquele projeto (o resto do bloco não muda).
    const pjDoHorario = !pm.tarefaId ? (t.projetoId && t.projetoId !== b.projetoId ? t.projetoId : '') : pm.projetoId || ''
    const novoPm = pm.tarefaId ? { ...pm, outras: [...(pm.outras || []), t.id] } : { ...pm, tarefaId: t.id, projetoId: pjDoHorario }
    ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: [...(b.tarefas || []).filter((x) => x !== t.id), t.id], pomos: { ...(b.pomos || {}), [i]: novoPm } } })
    lote(ops)
    toast('“' + t.titulo + '” às ' + hhmm(s.slot.inicio) + (pm.tarefaId ? ' (junto com ' + atuais.length + ')' : ''))
    onFechar()
  }
  function criarTarefa(e) {
    e.preventDefault()
    const titulo = nova.trim()
    if (!titulo) return
    const pj = verProj ? um('projeto', verProj) : null
    usar({ id: novoId(), titulo, projetoId: verProj || '', area: (pj && pj.area) || 'vida', estimativa: RITMO.trab, data: b.data, semana: null, feita: false, prioridade: false, criadoEm: new Date().toISOString() }, true)
  }
  const tirar = (id) => {
    const resto = noHorario.filter((x) => x !== id)
    lote([{ op: 'mudar', tipo: 'bloco', id: b.id, dados: { pomos: { ...(b.pomos || {}), [i]: { ...pm, tarefaId: resto[0] || '', outras: resto.slice(1), ...(resto.length ? {} : { projetoId: '' }) } } } }])
  }
  const opcao = (t, extra) => (
    <button key={t.id} type="button" className="pm-opt" onClick={() => usar(t)}>
      <span>{t.prio ? 'P' + t.prio + ' · ' : ''}{t.titulo}{extra ? <span className="small muted pm-opt-x">{extra}</span> : null}</span>{t.estimativa > 0 && <span className="small muted">{fmtMin(t.estimativa)}</span>}
    </button>
  )
  const projNome = (t) => { const pj = t.projetoId ? um('projeto', t.projetoId) : null; return pj ? nomeCurto(pj) : '' }
  return (
    <Sheet titulo={`${hhmm(s.slot.inicio)}–${hhmm(s.slot.fim)} · ${b.nome}`} onFechar={onFechar}>
      {atuais.length > 0 && <div className="pm-atual"><span className="small muted" style={{ width: '100%' }}>Neste horário{atuais.length > 1 ? ` · ${atuais.length} tarefas` : ''}</span>
        {atuais.map((t) => <div key={t.id} className="pm-atual-t"><b>{t.titulo}</b><button className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => tirar(t.id)}>tirar</button></div>)}
        <span className="small muted" style={{ width: '100%' }}>Criar ou escolher abaixo junta mais uma tarefa neste horário.</span></div>}
      <div className="pm-vp"><label className="small" style={{ fontWeight: 600 }} htmlFor="pm-vp">Projeto</label><OpcoesProjeto id="pm-vp" valor={verProj} onChange={setVerProj} /></div>
      <form className="pm-nova" onSubmit={criarTarefa}>
        <input type="text" id="pm-nova" value={nova} onChange={(e) => setNova(e.target.value)} placeholder={atuais.length ? 'Mais uma coisa neste horário?' : 'Nova tarefa neste horário'} aria-label="Nova tarefa para este pomodoro" />
        <button className="btn pri" type="submit"><Ico n="plus" /> Criar</button>
      </form>
      <div className="pm-opts">
        {doBloco.length > 0 && <><span className="sub">Deste bloco</span>{doBloco.map((t) => opcao(t))}</>}
        {continuar.length > 0 && <><span className="sub">Continuar · já têm horário hoje</span>{continuar.map((t) => opcao(t, 'também às ' + horasDe[t.id].join(', ')))}</>}
        {doProjeto.length > 0 && <><span className="sub">{verProj ? 'Tarefas do projeto' : 'Tarefas sem projeto'}</span>{doProjeto.map((t) => opcao(t, verProj && t.projetoId !== verProj && projNome(t) ? projNome(t) : ''))}</>}
        {!doBloco.length && !continuar.length && !doProjeto.length && <span className="small muted">Nenhuma tarefa aberta {verProj ? 'neste projeto' : 'sem projeto'}. Crie acima ou escolha outro projeto.</span>}
      </div>
      <div className="pm-acoes">
        <button className="btn" onClick={() => { lote(opsPomodoroFeito(b, i, !pm.feito, lista)); onFechar() }}><Ico n="check" s={13} /> {pm.feito ? 'Desmarcar feito' : 'Marcar como feito'}</button>
        {!pm.feito && <button className="btn" onClick={() => { lote([{ op: 'mudar', tipo: 'bloco', id: b.id, dados: { pomos: { ...(b.pomos || {}), [i]: { ...pm, pulado: true } } } }]); onFechar() }}>Não fiz</button>}
        {ehHoje && !pm.feito && <button className="btn pri" onClick={() => { acoes.focar(atual && !atual.feita ? atual : null, RITMO.trab, pausaPreferida(), { blocoId: b.id, i }); onFechar(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Ico n="play" /> Começar agora</button>}
      </div>
    </Sheet>
  )
}

/* ---------------- sessões, tempo, semana ---------------- */
export function UltimasSessoes({ data }) {
  const { lista, um } = useStore()
  const [abrir, setAbrir] = useState(null)
  const tarefas = lista('tarefa')
  const ss = lista('sessao').filter((s) => s.data === data).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || '')).slice(0, 6)
  return (
    <>
      <SecFoto chave="sec-sessoes"><h2>Últimas sessões</h2></SecFoto>
      {ss.length ? (
        <ul className="log md-sess">{ss.map((s) => { const i = inicioSessao(s); const t = tarefas.find((x) => x.id === s.tarefaId); return (
          <li key={s.id} onClick={() => setAbrir(s.id)} style={{ cursor: 'pointer' }} title="Corrigir esta sessão"><span className="num small muted">{i != null && s.origem === 'foco' ? hhmm(Math.max(0, i)) : '—'}</span><span className="n">{t ? t.titulo : s.nota || 'Foco'}</span><span className="num small muted">{fmtMin(s.min)}</span><Ico n="pen" s={12} /></li>) })}</ul>
      ) : <p className="small muted">Nenhuma sessão ainda{data === hoje() ? ' hoje' : ''}. Os pomodoros terminados aparecem aqui.</p>}
      {abrir && um('sessao', abrir) && <EditarSessao s={um('sessao', abrir)} onFechar={() => setAbrir(null)} />}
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
  // Tarefas de 10 min (casa) também entram na conta do tempo.
  let casa = 0
  for (const d of lista('pausa_dia').filter((x) => (quando === 'dia' ? x.id === data : x.id >= seg && x.id <= addD(seg, 6))))
    for (const [k, v] of Object.entries(d.tempos || {})) if ((d.feitas || []).includes(k)) casa += +v || 0
  if (casa) grupos['__casa'] = { nome: 'Tarefas de 10 min', cor: null, min: casa }
  const gs = Object.values(grupos).sort((a, b) => b.min - a.min)
  const max = Math.max(1, ...gs.map((g) => g.min))
  const total = gs.reduce((n, g) => n + g.min, 0)
  return (
    <>
      <SecFoto chave="sec-tempo"><h2>Onde foi seu tempo{total ? <span className="small muted" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}> · {fmtMin(total)}</span> : null} <span className="aux"><Seg itens={[['dia', 'Dia'], ['semana', 'Semana']]} valor={quando} onChange={setQuando} /></span></h2></SecFoto>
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
      <SecFoto chave="sec-semana"><h2>Semana <span className="aux">{Math.floor(total / RITMO.trab)} pomodoros · {fmtMin(total) || '0 min'}</span></h2></SecFoto>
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
      <SecFoto chave="sec-proximos"><h2>Próximos 6 dias</h2></SecFoto>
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
        : <p className="small muted" style={{ margin: '6px 0 2px' }}>Nada na Entrada para este dia.</p>}
      {semDia > 0 && <a className="small" href="#entrada">+ {semDia} recado{semDia > 1 ? 's' : ''} sem dia ›</a>}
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
        <h2>Entrada <span className="aux">{rs.length}</span></h2>
        <div className="listcard"><ul className="recados">{rs.map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setRecado} semData />)}</ul></div>
      </>}
      <div className="navrow"><span /><button className="btn pri" onClick={onVerDia}>Ver o dia inteiro</button></div>
    </Sheet>
  )
}

/** Uma tarefa dentro de um bloco (ou sem horário): concluir, abrir e mudar de horário. */
function LinhaAgenda({ t, data, onAbrir, onMover, rotulo, feitoMin, hora }) {
  const { alternar } = useTarefa()
  const f = feitaEm(t, data)
  return (
    <div className={'ag-t' + (f ? ' feito' : '')}>
      <button className={'pm-chk' + (f ? ' on' : '')} onClick={() => alternar(t, data)} aria-label={'Concluir: ' + t.titulo}>{f && <Ico n="check" s={11} />}</button>
      {hora != null && <span className="num ag-hora">{hhmm(hora)}</span>}
      <button className="ag-n" onClick={() => onAbrir && onAbrir(t)}>{t.prio ? <span className={'prio-tag p' + t.prio}>P{t.prio} </span> : null}{t.titulo}{feitoMin ? <span className="small ag-min"> · ⏱ {fmtMin(feitoMin)}</span> : t.estimativa ? <span className="small muted"> · {fmtMin(t.estimativa)}</span> : null}</button>
      {data === hoje() && !f && <span className="ag-play"><BotaoFocar t={t} /></span>}
      <button className="iconbtn ag-mv" onClick={onMover} aria-label={'Mudar o horário de ' + t.titulo} title={rotulo || 'mudar de horário'}>⇄</button>
    </div>
  )
}

/** Atrasadas: tarefas de dias que passaram e não foram feitas. Cada uma ganha um destino. */
function Atrasadas({ data, blocos, onAbrirTarefa }) {
  const { lista, lote, um, toast } = useStore()
  const { alternar } = useTarefa()
  const [aberto, setAberto] = useState(true)
  const [mover, setMover] = useState(null)
  const [outro, setOutro] = useState(null)
  if (data !== hoje()) return null
  const ats = lista('tarefa').filter((t) => !t.recorrencia && !t.entrada && t.data && t.data < data && !t.feita)
    .sort((a, b) => (b.data || '').localeCompare(a.data || '') || porPrio(a, b))
  const todos = lista('bloco')
  const pj = (t) => { const p = t.projetoId ? um('projeto', t.projetoId) : null; return p ? nomeCurto(p) : '' }
  function paraHoje(t) {
    lote([{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data, semana: null } }, ...opsTirarDosBlocos(todos.filter((b) => b.data !== data), t.id)])
    setMover({ ...t, data })
  }
  function semData(t) {
    lote([{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data: '', semana: null } }, ...opsTirarDosBlocos(todos, t.id)])
    toast('“' + t.titulo + '” sem data · fica ' + (pj(t) ? 'em ' + pj(t) : 'nas tarefas a planejar'))
  }
  return (
    <>
      {ats.length > 0 && (
        <div className="atr-card">
          <button className="atr-cab" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
            <b>Atrasadas</b><span className="atr-n">{ats.length}</span><span className="small muted" style={{ marginLeft: 'auto' }}>{aberto ? 'recolher' : 'ver'}</span>
          </button>
          {aberto && ats.map((t) => (
            <div key={t.id} className="atr-t">
              <button className="pm-chk" onClick={() => alternar(t, t.data)} aria-label={'Concluir: ' + t.titulo} />
              <div className="atr-m">
                <button className="ag-n" onClick={() => onAbrirTarefa && onAbrirTarefa(t)}>{t.prio ? <span className={'prio-tag p' + t.prio}>P{t.prio} </span> : null}{t.titulo}</button>
                <span className="small muted">{[pj(t), 'era de ' + DSEM3[new Date(t.data + 'T12:00').getDay()].toLowerCase() + ' ' + curto(t.data)].filter(Boolean).join(' · ')}</span>
                <div className="atr-b">
                  <button className="btn sm" onClick={() => paraHoje(t)}>Hoje</button>
                  <button className="btn sm" onClick={() => setOutro(t)}>Outro dia</button>
                  <button className="btn sm" onClick={() => semData(t)}>Tirar a data</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {mover && <MoverTarefa t={mover} blocos={blocos} onFechar={() => setMover(null)} />}
      {outro && <ColocarNoDia t={outro} titulo="Mudar de dia" onFechar={() => setOutro(null)} />}
    </>
  )
}

/** Mudar a tarefa de bloco (ou tirar do horário), no mesmo dia. */
function MoverTarefa({ t, blocos, onFechar }) {
  const { lote, um, toast, lista } = useStore()
  const [outroDia, setOutroDia] = useState(false)
  const atual = blocos.find((b) => (b.tarefas || []).includes(t.id))
  const tc = lista('tarefa').find((x) => x.id === t.id) || t
  const pj = tc.projetoId ? um('projeto', tc.projetoId) : null
  function semData() {
    lote([{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data: '', semana: null } }, ...opsTirarDosBlocos(lista('bloco'), t.id)])
    toast('“' + t.titulo + '” sem data · fica ' + (pj ? 'em ' + nomeCurto(pj) : 'nas tarefas a planejar') + ', aguardando')
    onFechar()
  }
  const [horaSolta, setHoraSolta] = useState(tc.hora != null && tc.hora !== '' ? hhmm(tc.hora) : '')
  if (outroDia) return <ColocarNoDia t={tc} titulo="Mudar de dia" onFechar={onFechar} />
  function soHorario(e) {
    e.preventDefault()
    if (!horaSolta) return
    const [h, m] = horaSolta.split(':').map(Number)
    const ops = [{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { hora: h * 60 + (m || 0) } }]
    for (const x of blocos) if ((x.tarefas || []).includes(t.id)) ops.push({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { tarefas: x.tarefas.filter((i) => i !== t.id) } })
    lote(ops); toast('“' + t.titulo + '” às ' + horaSolta + ', sem bloco'); onFechar()
  }
  function para(b) {
    const ops = [...(tc.hora != null && tc.hora !== '' ? [{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { hora: null } }] : [])]
    for (const x of blocos) {
      const tem = (x.tarefas || []).includes(t.id)
      if (tem && (!b || x.id !== b.id)) ops.push({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { tarefas: x.tarefas.filter((i) => i !== t.id) } })
      if (b && x.id === b.id && !tem) ops.push({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { tarefas: [...(x.tarefas || []), t.id] } })
    }
    if (ops.length) lote(ops)
    toast(b ? '“' + t.titulo + '” às ' + hhmm(b.inicio) : '“' + t.titulo + '” sem horário')
    onFechar()
  }
  return (
    <Sheet titulo="Mudar de horário" onFechar={onFechar}>
      <p className="small muted" style={{ marginTop: -6 }}>{t.titulo}</p>
      <div className="pm-opts">
        {blocos.map((b) => (
          <button key={b.id} className="pm-opt" aria-pressed={atual && atual.id === b.id} onClick={() => para(b)} style={corBloco(b, um)}>
            <span><b className="num" style={{ fontWeight: 600 }}>{hhmm(b.inicio)}</b> {b.nome}</span><span className="small muted">até {hhmm(b.fim)}</span>
          </button>))}
        <button className="pm-opt" aria-pressed={!atual && (tc.hora == null || tc.hora === '')} onClick={() => para(null)}><span>Sem horário (só no dia)</span></button>
      </div>
      <form className="mv-hora" onSubmit={soHorario}>
        <label htmlFor="mv-h" className="small">Num horário, sem bloco</label>
        <input type="time" id="mv-h" value={horaSolta} onChange={(e) => setHoraSolta(e.target.value)} />
        <button className="btn sm" type="submit">Pôr</button>
      </form>
      <div className="mv-dia">
        <button className="btn" onClick={() => setOutroDia(true)}><Ico n="cal" s={14} /> Mudar de dia</button>
        <button className="btn" onClick={semData}>Tirar a data</button>
      </div>
      <p className="small muted">“Tirar a data” deixa a tarefa {pj ? <>no projeto <b>{nomeCurto(pj)}</b></> : 'nas tarefas a planejar'}, aguardando um dia.</p>
    </Sheet>
  )
}

/** “+ tarefa” num bloco: escrever uma nova ou puxar uma tarefa do dia ou a planejar. */
function PorNoBloco({ b, data, onFechar }) {
  const { lista, lote, toast, um } = useStore()
  const [texto, setTexto] = useState('')
  const tarefas = lista('tarefa')
  const blocos = lista('bloco').filter((x) => x.data === data)
  const emBloco = new Set(blocos.flatMap((x) => x.tarefas || []))
  const alocadas = new Set(blocos.flatMap((x) => [...(x.tarefas || []), ...Object.values(x.pomos || {}).flatMap((v) => [v.tarefaId, ...(v.outras || [])])]).filter(Boolean))
  const doDia = tarefasDoDia(tarefas, data).filter((t) => !t.recorrencia && !t.feita && !alocadas.has(t.id))
  const semDia = tarefas.filter((t) => !t.recorrencia && !t.feita && !t.entrada && !t.data).sort(porPrio).slice(0, 20)
  function colocar(t) {
    const ops = []
    if (!t.id) { const id = novoId(); ops.push({ op: 'criar', tipo: 'tarefa', id, dados: { ...t, data } }); t = { ...t, id } }
    else if (t.data !== data) ops.push({ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data, semana: null, entrada: false } })
    for (const x of blocos) if (x.id !== b.id && (x.tarefas || []).includes(t.id)) ops.push({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { tarefas: x.tarefas.filter((i) => i !== t.id) } })
    ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: [...(b.tarefas || []).filter((i) => i !== t.id), t.id] } })
    lote(ops)
    toast('“' + t.titulo + '” em ' + b.nome + ' (' + hhmm(b.inicio) + ')')
    onFechar()
  }
  const opt = (t) => <button key={t.id} className="pm-opt" onClick={() => colocar(t)}><span>{t.prio ? 'P' + t.prio + ' · ' : ''}{t.titulo}</span><span className="small muted">{emBloco.has(t.id) ? 'mudar para cá' : t.estimativa ? fmtMin(t.estimativa) : ''}</span></button>
  return (
    <Sheet titulo={`${b.nome} · ${hhmm(b.inicio)}–${hhmm(b.fim)}`} onFechar={onFechar}>
      <form style={{ display: 'flex', gap: 8, marginBottom: 12 }} onSubmit={(e) => { e.preventDefault(); const tt = texto.trim(); if (tt) colocar({ titulo: tt, projetoId: b.projetoId || '', area: (b.projetoId && (um('projeto', b.projetoId) || {}).area) || 'vida', feita: false, prioridade: false, estimativa: 0, semana: null, criadoEm: new Date().toISOString() }) }}>
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nova tarefa neste horário" aria-label="Nova tarefa neste horário" />
        <button className="btn sm pri" type="submit"><Ico n="plus" /> Pôr</button>
      </form>
      <div className="pm-opts">
        {doDia.length > 0 && <><span className="sub">Tarefas deste dia</span>{doDia.map(opt)}</>}
        {semDia.length > 0 && <><span className="sub" style={{ marginTop: 8 }}>A planejar (sem dia)</span>{semDia.map(opt)}</>}
        {!doDia.length && !semDia.length && <span className="small muted">Nenhuma tarefa para puxar. Escreva uma acima.</span>}
      </div>
    </Sheet>
  )
}

/** Encaixar algo num horário livre: descanso, atividade ou uma tarefa do dia. Cria um bloco nesse espaço. */
function Encaixar({ livre, data, onFechar }) {
  const { lista, lote, toast } = useStore()
  const [nome, setNome] = useState('Descanso')
  const [inicio, setInicio] = useState(livre.de)
  const max = livre.ate - livre.de
  const [dur, setDur] = useState(Math.min(30, max))
  const [sel, setSel] = useState([])
  const tarefas = tarefasDoDia(lista('tarefa'), data).filter((t) => !t.recorrencia && !t.feita)
  const alterna = (t) => setSel(sel.includes(t.id) ? sel.filter((x) => x !== t.id) : [...sel, t.id])
  const durs = [...new Set([15, 30, 45, 60, max].filter((m) => m > 0 && m <= max))].sort((a, b) => a - b)
  const lerHora = (v) => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + (m || 0) }
  function salvar() {
    if (sel.length) {
      // Tarefas: ficam no horário, soltas (sem criar bloco), uma depois da outra.
      const ops = []
      let h = inicio
      for (const id of sel) {
        const t = tarefas.find((x) => x.id === id)
        ops.push({ op: 'mudar', tipo: 'tarefa', id, dados: { hora: h } })
        h += Math.max(10, +(t && t.estimativa) || 30)
      }
      for (const x of lista('bloco').filter((y) => y.data === data)) {
        const ts = (x.tarefas || []).filter((id) => !sel.includes(id))
        let mudou = ts.length !== (x.tarefas || []).length
        const pomos = {}
        for (const [k, v] of Object.entries(x.pomos || {})) {
          const ids = [v.tarefaId, ...(v.outras || [])].filter(Boolean)
          const r = ids.filter((id) => !sel.includes(id))
          if (r.length !== ids.length) mudou = true
          pomos[k] = { ...v, tarefaId: r[0] || '', outras: r.slice(1) }
        }
        if (mudou) ops.push({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { tarefas: ts, pomos } })
      }
      lote(ops)
      toast((sel.length > 1 ? sel.length + ' tarefas' : '“' + tarefas.find((x) => x.id === sel[0]).titulo + '”') + ' às ' + hhmm(inicio))
      onFechar()
      return
    }
    const t = null
    const n = nome.trim() || 'Bloco'
    // As tarefas escolhidas saem do horário onde estavam (blocos e pomodoros do dia).
    const ops = []
    for (const x of lista('bloco').filter((y) => y.data === data)) {
      const ts = (x.tarefas || []).filter((id) => !sel.includes(id))
      const pomos = {}
      let mudou = ts.length !== (x.tarefas || []).length
      for (const [k, v] of Object.entries(x.pomos || {})) {
        const ids = [v.tarefaId, ...(v.outras || [])].filter((id) => id && !sel.includes(id))
        if (ids.length !== [v.tarefaId, ...(v.outras || [])].filter(Boolean).length) mudou = true
        pomos[k] = { ...v, tarefaId: ids[0] || '', outras: ids.slice(1) }
      }
      if (mudou && sel.length) ops.push({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { tarefas: ts, pomos } })
    }
    ops.push({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { data, nome: n.length > 60 ? n.slice(0, 57) + '…' : n, area: /descanso|pausa/i.test(n) ? null : 'neutro', projetoId: t ? t.projetoId || '' : '', inicio, fim: Math.min(inicio + dur, 24 * 60 - 1), tarefas: sel, feito: false } })
    lote(ops)
    toast(n + ' às ' + hhmm(inicio))
    onFechar()
  }
  return (
    <Sheet titulo={`Livre · ${hhmm(livre.de)}–${hhmm(livre.ate)}`} onFechar={onFechar}>
      {tarefas.length > 0 && <div className="field"><label>Tarefas do dia <span className="small muted" style={{ fontWeight: 400 }}>(ficam neste horário, sem criar bloco)</span></label>
        <div className="pm-opts" style={{ marginTop: 6 }}>{tarefas.map((t) => <button key={t.id} type="button" className="pm-opt" aria-pressed={sel.includes(t.id)} onClick={() => alterna(t)}><span>{sel.includes(t.id) ? '✓ ' : ''}{t.titulo}</span>{t.estimativa > 0 && <span className="small muted">{fmtMin(t.estimativa)}</span>}</button>)}</div></div>}
      {!sel.length && <div className="field"><label>{tarefas.length ? 'Ou um bloco' : 'O que encaixar?'}</label>
        <div className="chips">{['Descanso', 'Tarefa de casa', 'Caminhada', 'Leitura', 'Entrada'].map((x) => <button key={x} type="button" className="chip" aria-pressed={nome === x} onClick={() => setNome(x)}>{x}</button>)}</div>
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ou escreva" aria-label="Nome" style={{ marginTop: 8 }} />
      </div>}
      <div className="field"><label htmlFor="enc-i">Começa</label><input type="time" id="enc-i" value={hhmm(inicio)} onChange={(e) => setInicio(Math.max(livre.de, Math.min(lerHora(e.target.value), livre.ate - 5)))} style={{ maxWidth: 140 }} /></div>
      {!sel.length && <div className="field"><label>Quanto tempo</label><div className="chips">{durs.map((m) => <button key={m} type="button" className="chip" aria-pressed={dur === m} onClick={() => setDur(m)}>{m === max ? 'todo (' + fmtMin(m) + ')' : fmtMin(m)}</button>)}</div></div>}
      <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={salvar}>{sel.length ? 'Pôr neste horário' : 'Criar bloco'}</button></div>
    </Sheet>
  )
}
