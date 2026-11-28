// Cartão do modo foco: 30 min de trabalho numa tarefa + 10 min de pausa de casa.
import { useState } from 'react'
import { useStore } from './store'
import { acoes, duracao, mmss, useTimer } from './timer'
import { fmtMin, hoje, tarefasDoDia } from './util'
import { Ico } from './ui'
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
        <p className="small muted" style={{ margin: 0 }}>Depois de {trab} min vem uma pausa de {casa} min para a casa{proxima ? ` (${proxima.nome})` : ''}. O tempo trabalhado fica registrado na tarefa.</p>
      </div>
    )
  }

  return (
    <div className={'card crono ' + (emCasa ? 'casa' : '')}>
      <div className="row-actions" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">{emCasa ? 'Pausa de casa' : 'Focando · ciclo ' + t.ciclo}</span>
        {t.pausadoEm > 0 && <span className="small muted">pausado</span>}
      </div>
      {!emCasa && (trocando || !t.tarefaId
        ? <div>{seletor(t.tarefaId, (id) => { acoes.trocarTarefa(achar(id)); setTrocando(false) })}</div>
        : <div className="foco-tarefa"><b>{t.tarefaTitulo}</b>{tarefa && (tarefa.tempoGasto || tarefa.estimativa) ? <span className="small muted">⏱ {fmtMin(tarefa.tempoGasto || 0) || '0 min'}{tarefa.estimativa ? ` de ${fmtMin(tarefa.estimativa)}` : ''}</span> : null}</div>)}
      <div className="crono-t num">{mmss(t.resta)}</div>
      <div className="bar a-fin" style={{ height: 6 }}><i style={{ width: pct + '%' }} /></div>
      <p className="crono-prox">
        {emCasa ? (proxima ? <>Agora: <b>{proxima.nome}</b></> : 'Levante, respire e cuide da casa.')
          : proxima ? <>Na próxima pausa: <b>{proxima.nome}</b></> : <span className="muted small">Sem pausas escolhidas para hoje (<a href="#pausas">escolher</a>).</span>}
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
      onClick={() => { if (ativa) return; acoes.focar(t); toast('Foco em “' + t.titulo + '”'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
      <Ico n="play" />
    </button>
  )
}
