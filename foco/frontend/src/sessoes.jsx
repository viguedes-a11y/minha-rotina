// Corrigir uma sessão de tempo (timer/cronômetro): trocar a tarefa, o horário, os minutos ou apagar.
// As horas saem da tarefa antiga e vão para a nova.
import { useState } from 'react'
import { useStore } from './store'
import { BuscarTarefa } from './foco'
import { Confirmar, Ico, Sheet, nomeCurto } from './ui'
import { hhmm } from './util'

const lerHora = (v) => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + (m || 0) }

export function EditarSessao({ s, onFechar }) {
  const { lista, um, lote, toast } = useStore()
  const tarefas = lista('tarefa')
  const atual = tarefas.find((t) => t.id === s.tarefaId) || null
  const [nova, setNova] = useState(atual)
  const [min, setMin] = useState(String(s.min || 0))
  const ini0 = s.inicio != null ? s.inicio : s.criadoEm ? new Date(s.criadoEm).getHours() * 60 + new Date(s.criadoEm).getMinutes() - (+s.min || 0) : null
  const [hora, setHora] = useState(ini0 != null ? hhmm(Math.max(0, ini0)) : '')
  const [buscar, setBuscar] = useState(false)
  const [apagar, setApagar] = useState(false)
  const pj = (t) => { const p = t && t.projetoId ? um('projeto', t.projetoId) : null; return p ? nomeCurto(p) : '' }
  if (buscar) return <BuscarTarefa onFechar={() => setBuscar(false)} onEscolher={(t) => { setNova(t); setBuscar(false) }} />
  const tirar = (t, m) => (t ? [{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { tempoGasto: Math.max(0, (t.tempoGasto || 0) - m) } }] : [])
  if (apagar) return <Confirmar texto="Apagar esta sessão? O tempo sai da tarefa." sim="Apagar" onSim={() => { lote([...tirar(atual, s.min || 0), { op: 'remover', tipo: 'sessao', id: s.id }]); toast('Sessão apagada'); onFechar() }} onNao={() => setApagar(false)} />
  function salvar() {
    const m = Math.max(1, Math.round(+String(min).replace(',', '.') || 0))
    const ops = []
    if (nova && atual && nova.id === atual.id) {
      if (m !== s.min) ops.push({ op: 'mudar', tipo: 'tarefa', id: atual.id, dados: { tempoGasto: Math.max(0, (atual.tempoGasto || 0) - (s.min || 0) + m) } })
    } else {
      ops.push(...tirar(atual, s.min || 0))
      if (nova) ops.push({ op: 'mudar', tipo: 'tarefa', id: nova.id, dados: { tempoGasto: (nova.tempoGasto || 0) + m } })
    }
    ops.push({ op: 'mudar', tipo: 'sessao', id: s.id, dados: { tarefaId: nova ? nova.id : '', projetoId: nova ? nova.projetoId || '' : '', min: m, ...(hora ? { inicio: lerHora(hora) } : {}), ...(nova && atual && nova.id !== atual.id ? { pomoRef: '' } : {}) } })
    lote(ops)
    toast('Sessão corrigida')
    onFechar()
  }
  return (
    <Sheet titulo="Sessão de tempo" onFechar={onFechar}>
      <div className="field"><label>Tarefa</label>
        <button type="button" className="pm-opt" onClick={() => setBuscar(true)}>
          <span>{nova ? nova.titulo : 'Sem tarefa'}{nova && pj(nova) ? <span className="small muted pm-opt-x">{pj(nova)}</span> : null}</span><span className="small muted">trocar ›</span>
        </button></div>
      <div className="datas2">
        <div className="field"><label htmlFor="ss-h">Começou às</label><input type="time" id="ss-h" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        <div className="field"><label htmlFor="ss-m">Minutos</label><input type="text" inputMode="numeric" id="ss-m" value={min} onChange={(e) => setMin(e.target.value)} /></div>
      </div>
      <div className="navrow">
        <button className="btn danger" onClick={() => setApagar(true)}><Ico n="trash" /> Apagar</button>
        <button className="btn pri" onClick={salvar}>Salvar</button>
      </div>
    </Sheet>
  )
}
