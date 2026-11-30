// Cartão do modo foco: 30 min de trabalho numa tarefa + 10 min para uma tarefa da casa.
import { useState } from 'react'
import { useStore } from './store'
import { acoes, duracao, guardarModo, guardarPausa, hms, mmss, modoPreferido, pausaPreferida, useTimer } from './timer'
import { RITMO, fmtMin, hhmm, hoje, tarefasDoDia } from './util'
import { Ico, OpcoesProjeto, Seg } from './ui'
import { usePausasDoDia } from './pages/Pausas'

export function CartaoFoco() {
  const { lista, mudar, toast } = useStore()
  const P = usePausasDoDia(hoje())
  const proxima = P.sel.find((x) => !P.feitas.includes(x.id))
  const t = useTimer(proxima ? proxima.nome : '')
  const candidatas = tarefasDoDia(lista('tarefa'), hoje()).filter((x) => !x.recorrencia && !x.feita)
    .sort((a, b) => Number(!!b.prioridade) - Number(!!a.prioridade))
  const [escolha, setEscolha] = useState('')
  const [trab, setTrab] = useState(t.trab)
  const [casa, setCasa] = useState(t.casa)
  const [trocando, setTrocando] = useState(false)
  const tarefa = t.tarefaId ? lista('tarefa').find((x) => x.id === t.tarefaId) : null
  const emCasa = t.rodando && t.fase === 'casa'
  const pct = t.rodando ? 100 - Math.round((t.resta / duracao(t)) * 100) : 0
  const sel = escolha || (candidatas[0] ? candidatas[0].id : '')
  const achar = (id) => candidatas.find((x) => x.id === id) || null

  const seletor = (valor, onChange) => (
    <select value={valor} onChange={(e) => onChange(e.target.value)} aria-label="Tarefa em foco">
      {candidatas.map((x) => <option key={x.id} value={x.id}>{x.prioridade ? '★ ' : ''}{x.titulo}{x.estimativa ? ` · ${fmtMin(x.estimativa)}` : ''}</option>)}
      <option value="">Sem tarefa específica</option>
    </select>
  )

  function concluir() {
    if (!tarefa) return
    acoes.trocarTarefa(null)
    mudar('tarefa', tarefa.id, { feita: true, feitaEm: new Date().toISOString() })
    toast('“' + tarefa.titulo + '” concluída. Escolha a próxima.')
    setTrocando(true)
  }

  if (!t.rodando) {
    return (
      <div className="card crono">
        <span className="eyebrow">Modo foco · ritmo {trab} + {casa}</span>
        <label className="small muted" htmlFor="foco-t">No que você vai trabalhar agora?</label>
        {candidatas.length ? seletor(sel, setEscolha) : <p className="small muted" style={{ margin: 0 }}>Nenhuma tarefa para hoje. Você pode focar sem tarefa específica ou adicionar uma no +.</p>}
        <div className="crono-cfg">
          <span className="small muted">Trabalho</span>
          <div className="chips">{[25, 30, 45, 50].map((m) => <button key={m} className="chip" aria-pressed={trab === m} onClick={() => setTrab(m)}>{m} min</button>)}</div>
          <span className="small muted">Casa</span>
          <div className="chips">{[5, 10, 15].map((m) => <button key={m} className="chip" aria-pressed={casa === m} onClick={() => setCasa(m)}>{m} min</button>)}</div>
        </div>
        <button className="btn pri" style={{ justifyContent: 'center', width: '100%', marginTop: 6 }} onClick={() => acoes.focar(achar(sel), trab, casa)}><Ico n="play" /> Começar foco</button>
        <p className="small muted" style={{ margin: 0 }}>Depois de {trab} min vêm {casa} min para uma tarefa da casa{proxima ? ` (${proxima.nome})` : ''}. O tempo trabalhado fica registrado na tarefa.</p>
      </div>
    )
  }

  return (
    <div className={'card crono ' + (emCasa ? 'casa' : '')}>
      <div className="row-actions" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">{emCasa ? 'Tarefa de 10 min' : 'Focando · ciclo ' + t.ciclo}</span>
        {t.pausadoEm > 0 && <span className="small muted">pausado</span>}
      </div>
      {!emCasa && (trocando || !t.tarefaId
        ? <div>{seletor(t.tarefaId, (id) => { acoes.trocarTarefa(achar(id)); setTrocando(false) })}</div>
        : <div className="foco-tarefa"><b>{t.tarefaTitulo}</b>{tarefa && (tarefa.tempoGasto || tarefa.estimativa) ? <span className="small muted">⏱ {fmtMin(tarefa.tempoGasto || 0) || '0 min'}{tarefa.estimativa ? ` de ${fmtMin(tarefa.estimativa)}` : ''}</span> : null}</div>)}
      <div className="crono-t num">{mmss(t.resta)}</div>
      <div className="bar a-fin" style={{ height: 6 }}><i style={{ width: pct + '%' }} /></div>
      <p className="crono-prox">
        {emCasa ? (proxima ? <>Agora: <b>{proxima.nome}</b></> : 'Levante, respire e cuide da casa.')
          : proxima ? <>Depois do foco: <b>{proxima.nome}</b></> : <span className="muted small">Sem tarefas de 10 min para hoje (<a href="#pausas">escolher</a>).</span>}
      </p>
      <div className="row-actions">
        {t.pausadoEm ? <button className="btn pri" onClick={acoes.continuar}><Ico n="play" /> Continuar</button> : <button className="btn" onClick={acoes.pausar}>Pausar</button>}
        {emCasa && proxima && <button className="btn pri" onClick={() => P.alternar(proxima.id)}><Ico n="check" s={13} /> Feito</button>}
        {!emCasa && tarefa && <button className="btn pri" onClick={concluir}><Ico n="check" s={13} /> Concluir tarefa</button>}
        {!emCasa && !trocando && t.tarefaId && <button className="btn" onClick={() => setTrocando(true)}>Trocar tarefa</button>}
        <button className="btn" onClick={acoes.pular}>{emCasa ? 'Voltar ao trabalho' : 'Ir para a pausa'}</button>
        <button className="btn danger" onClick={acoes.parar}>Parar</button>
      </div>
    </div>
  )
}

/** Botão ▶ das tarefas: começa o foco nela. */
export function BotaoFocar({ t }) {
  const { toast } = useStore()
  const tm = useTimer('')
  const ativa = tm.rodando && tm.tarefaId === t.id
  if (t.recorrencia || t.feita) return null
  return (
    <button className={'iconbtn' + (ativa ? ' on' : '')} title={ativa ? 'Em foco agora' : 'Focar nesta tarefa'} aria-label={ativa ? 'Em foco agora' : 'Focar nesta tarefa'}
      onClick={() => { if (ativa) return; acoes.comecar(t); toast((modoPreferido() === 'cronometro' ? 'Cronômetro em “' : 'Foco em “') + t.titulo + '”'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
      <Ico n="play" />
    </button>
  )
}

/** Timer em anel do “Meu dia”: pomodoro 30/10 ligado ao pomodoro do DRD que está acontecendo agora. */
export function TimerAnel({ agora, aoEscolherPomodoro }) {
  const { lista, mudar, criar, toast } = useStore()
  const P = usePausasDoDia(hoje())
  const pausaSlot = agora && agora.pausa ? agora.pausa : null
  const proxima = pausaSlot || P.sel.find((x) => !P.feitas.includes(x.id))
  const t = useTimer(proxima ? proxima.nome : '')
  const candidatas = tarefasDoDia(lista('tarefa'), hoje()).filter((x) => !x.recorrencia && !x.feita)
    .sort((a, b) => Number(!!b.prioridade) - Number(!!a.prioridade))
  const [escolha, setEscolha] = useState('')
  const [trocando, setTrocando] = useState(false)
  const [modo, setModoSt] = useState(modoPreferido)
  const [pausa, setPausaSt] = useState(pausaPreferida)
  const setPausa = (m) => { setPausaSt(m); guardarPausa(m); if (t.rodando && t.modo !== 'cronometro') acoes.mudarPausa(m) }
  const escolhaPausa = (
    <div className="pausa-esc"><span className="small muted">pausa</span>
      {[10, 15].map((m) => <button key={m} type="button" className="chip" aria-pressed={(t.rodando && t.modo !== 'cronometro' ? t.casa : pausa) === m} onClick={() => setPausa(m)}>{m} min</button>)}</div>
  )
  const setModo = (m) => { setModoSt(m); guardarModo(m) }
  const tarefa = t.tarefaId ? lista('tarefa').find((x) => x.id === t.tarefaId) : null
  const emCasa = t.rodando && t.fase === 'casa'
  const crono = t.rodando ? t.modo === 'cronometro' : modo === 'cronometro'
  const total = t.rodando ? duracao(t) : RITMO.trab * 60000
  const resta = t.rodando ? t.resta : total
  const frac = crono ? (t.rodando ? (t.corrido % 3600000) / 3600000 : 0) : t.rodando ? 1 - resta / total : 0
  const R = 74, C = 2 * Math.PI * R
  const sugerida = agora && agora.tarefa && !agora.tarefa.feita ? agora.tarefa.id : ''
  const sel = escolha || sugerida || (candidatas[0] ? candidatas[0].id : '')
  const achar = (id) => lista('tarefa').find((x) => x.id === id) || null
  const opcoes = [...(agora && agora.tarefa && !candidatas.some((x) => x.id === agora.tarefa.id) ? [agora.tarefa] : []), ...candidatas]
  // Tarefa nova anotada direto no timer (o tempo já conta nela).
  const [nova, setNova] = useState(false)
  const [novoTitulo, setNovoTitulo] = useState('')
  const [novoProj, setNovoProj] = useState('')
  const seletor = (valor, onChange) => (
    <select value={nova ? '__nova' : valor} onChange={(e) => { if (e.target.value === '__nova') setNova(true); else { setNova(false); onChange(e.target.value) } }} aria-label="Tarefa em foco">
      {opcoes.map((x) => <option key={x.id} value={x.id}>{x.prioridade ? '★ ' : ''}{x.titulo}{x.estimativa ? ` · ${fmtMin(x.estimativa)}` : ''}</option>)}
      <option value="">Sem tarefa específica</option>
      <option value="__nova">+ Anotar uma tarefa nova</option>
    </select>
  )
  const camposNova = nova && (
    <div className="anel-nova">
      <input type="text" value={novoTitulo} onChange={(e) => setNovoTitulo(e.target.value)} placeholder="O que você vai fazer agora?" aria-label="Nova tarefa" autoFocus />
      <OpcoesProjeto valor={novoProj} onChange={setNovoProj} />
    </div>
  )
  function criarNova() {
    const titulo = novoTitulo.trim()
    if (!titulo) { toast('Escreva a tarefa.'); return undefined }
    const id = criar('tarefa', { titulo, projetoId: novoProj || '', data: hoje(), semana: null, feita: false, prioridade: false, estimativa: 0, criadoEm: new Date().toISOString() })
    setNova(false); setNovoTitulo(''); setNovoProj('')
    return { id, titulo }
  }
  function concluir() {
    if (!tarefa) return
    acoes.trocarTarefa(null)
    mudar('tarefa', tarefa.id, { feita: true, feitaEm: new Date().toISOString() })
    toast('“' + tarefa.titulo + '” concluída. Escolha a próxima.')
    setTrocando(true)
  }
  function comecar() {
    let tk = achar(sel)
    if (nova) { tk = criarNova(); if (!tk) return }
    let pomo = null
    if (agora && agora.b && !agora.pausaAgora && !agora.feito) {
      pomo = { blocoId: agora.b.id, i: agora.slot.i }
      const pm = agora.b.pomos || {}
      if (tk && (!agora.tarefa || agora.tarefa.id !== tk.id)) mudar('bloco', agora.b.id, { pomos: { ...pm, [agora.slot.i]: { ...(pm[agora.slot.i] || {}), tarefaId: tk.id } } })
    }
    acoes.focar(tk, RITMO.trab, pausa, pomo)
  }
  const pomoAtual = t.rodando && t.pomo && agora && agora.b && t.pomo.blocoId === agora.b.id ? agora : null
  return (
    <div className={'card anel-card ' + (emCasa ? 'casa' : '')}>
      <div className="anel" aria-live="polite">
        <svg viewBox="0 0 170 170" aria-hidden="true">
          <circle cx="85" cy="85" r={R} className="anel-fundo" />
          <circle cx="85" cy="85" r={R} className="anel-prog" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 85 85)" />
        </svg>
        <div className="anel-txt">
          <span className="num anel-t">{crono ? hms(t.rodando ? t.corrido : 0) : mmss(resta)}</span>
          <span className="small muted">{crono ? 'cronômetro · sem pausas' : emCasa ? `pausa · ${t.casa} min` : `foco · ${t.rodando ? t.trab : RITMO.trab} min`}{t.pausadoEm ? ' · pausado' : ''}</span>
        </div>
      </div>
      {!t.rodando ? (
        <>
          <Seg itens={[['pomodoro', `Pomodoro ${RITMO.trab}/${RITMO.pausa}`], ['cronometro', 'Cronômetro']]} valor={modo} onChange={setModo} />
          {!crono && agora && agora.b ? (
            <button className="anel-agora" onClick={() => aoEscolherPomodoro && aoEscolherPomodoro(agora)}>
              <span className="small muted">{agora.pausaAgora ? 'pausa depois do' : agora.proximo ? `próximo, às ${hhmm(agora.slot.inicio)} ·` : 'agora ·'} pomodoro {agora.slot.i + 1} de {agora.b.nome}</span>
              <b>{agora.tarefa ? agora.tarefa.titulo : 'Escolher a tarefa'}</b>
            </button>
          ) : <span className="small muted" style={{ textAlign: 'center' }}>No que você vai trabalhar agora?</span>}
          {seletor(sel, setEscolha)}
          {camposNova}
          <button className="btn pri" style={{ justifyContent: 'center', width: '100%' }} onClick={crono ? () => { let tk = achar(sel); if (nova) { tk = criarNova(); if (!tk) return } acoes.cronometro(tk) } : comecar}>
            <Ico n="play" /> {crono ? 'Começar cronômetro' : `Começar foco de ${RITMO.trab} min`}</button>
          <p className="small muted" style={{ margin: 0, textAlign: 'center' }}>{crono ? 'Conta o tempo direto, sem pausas, até você parar. O tempo fica na tarefa.' : `Depois vêm ${pausa} min de pausa${proxima ? ` (${proxima.nome})` : ''}.`}</p>
          {!crono && escolhaPausa}
        </>
      ) : (
        <>
          {!emCasa && (trocando || !t.tarefaId
            ? <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>{seletor(t.tarefaId, (id) => { acoes.trocarTarefa(achar(id)); setTrocando(false) })}{camposNova}
              {nova && <button className="btn sm pri" onClick={() => { const tk = criarNova(); if (tk) { acoes.trocarTarefa(tk); setTrocando(false) } }}>Usar esta tarefa</button>}</div>
            : <div className="anel-tarefa"><span className="small muted">{pomoAtual ? `pomodoro ${pomoAtual.slot.i + 1} · ${pomoAtual.b.nome}` : 'agora'}</span><b>{t.tarefaTitulo}</b>
              {tarefa && (tarefa.tempoGasto || tarefa.estimativa) ? <span className="small muted">⏱ {fmtMin(tarefa.tempoGasto || 0) || '0 min'}{tarefa.estimativa ? ` de ${fmtMin(tarefa.estimativa)}` : ''}</span> : null}</div>)}
          {!crono && !emCasa && escolhaPausa}
          {emCasa && <div className="anel-tarefa"><span className="small muted">pausa</span><b>{proxima ? proxima.nome : 'Levante, respire e cuide da casa.'}</b></div>}
          <div className="row-actions" style={{ justifyContent: 'center' }}>
            {t.pausadoEm ? <button className="btn sm pri" onClick={acoes.continuar}><Ico n="play" /> Continuar</button> : <button className="btn sm" onClick={acoes.pausar}>Pausar</button>}
            {!crono && <button className="btn sm" onClick={acoes.pular}>{emCasa ? 'Voltar ao foco' : 'Pular'}</button>}
            {emCasa && proxima && !P.feitas.includes(proxima.id) && P.sel.some((x) => x.id === proxima.id) && <button className="btn sm pri" onClick={() => P.alternar(proxima.id)}><Ico n="check" s={13} /> Feito</button>}
            {!emCasa && tarefa && <button className="btn sm" onClick={concluir}><Ico n="check" s={13} /> Concluir</button>}
            {!emCasa && !trocando && t.tarefaId && <button className="btn sm" onClick={() => setTrocando(true)}>Trocar</button>}
            <button className="btn sm danger" onClick={() => { const min = Math.round(t.corrido / 60000); acoes.parar(); if (crono && t.tarefaId) toast(`${min ? fmtMin(min) : 'Menos de 1 min'} em “${t.tarefaTitulo}”`) }}>{crono ? 'Parar e salvar' : 'Parar'}</button>
          </div>
        </>
      )}
    </div>
  )
}
