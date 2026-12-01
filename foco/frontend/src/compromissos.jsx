// Compromissos: hora marcada fora dos projetos (médico, reunião, escola…). Registro “compromisso”.
// Aparecem no Mês (um risquinho por compromisso: em cima de manhã, no meio à tarde, embaixo à noite),
// numa lista embaixo do calendário e na Agenda do dia.
import { useState } from 'react'
import { useStore } from './store'
import { Confirmar, Ico, Sheet } from './ui'
import { DSEM3, curto, hhmm } from './util'

/** 'manha' | 'tarde' | 'noite' (sem hora: manhã). */
export const periodo = (c) => (c.inicio == null || c.inicio === '' ? 'manha' : c.inicio < 12 * 60 ? 'manha' : c.inicio < 18 * 60 ? 'tarde' : 'noite')
export const porHora = (a, b) => (a.data || '').localeCompare(b.data || '') || (a.inicio ?? -1) - (b.inicio ?? -1)
export const horaDe = (c) => (c.inicio == null || c.inicio === '' ? 'dia todo' : hhmm(c.inicio) + (c.fim ? '–' + hhmm(c.fim) : ''))
const lerHora = (v) => { if (!v) return null; const [h, m] = v.split(':').map(Number); return h * 60 + (m || 0) }
export const diaCurto = (d) => DSEM3[new Date(d + 'T12:00').getDay()].toLowerCase() + ' ' + curto(d)

export function useCompromissos() {
  const { lista } = useStore()
  return lista('compromisso').sort(porHora)
}

export function EditarCompromisso({ c, data, onFechar }) {
  const { criar, mudar, remover, toast } = useStore()
  const [f, setF] = useState({ titulo: c?.titulo || '', data: c?.data || data, inicio: c?.inicio != null && c?.inicio !== '' ? hhmm(c.inicio) : '', fim: c?.fim ? hhmm(c.fim) : '', local: c?.local || '', notas: c?.notas || '' })
  const [conf, setConf] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  function salvar(e) {
    e.preventDefault()
    const titulo = f.titulo.trim()
    if (!titulo) { toast('Escreva o compromisso.'); return }
    const dados = { titulo, data: f.data, inicio: lerHora(f.inicio), fim: lerHora(f.fim), local: f.local.trim(), notas: f.notas.trim() }
    if (c) mudar('compromisso', c.id, dados)
    else { criar('compromisso', { ...dados, criadoEm: new Date().toISOString() }); toast('Compromisso marcado · ' + diaCurto(f.data)) }
    onFechar()
  }
  if (conf) return <Confirmar texto={`Excluir “${c.titulo}”?`} onSim={() => { remover('compromisso', c.id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo={c ? 'Compromisso' : 'Novo compromisso'} onFechar={onFechar}>
      <form onSubmit={salvar}>
        <div className="field"><label htmlFor="cp-t">O quê?</label><input type="text" id="cp-t" autoFocus={!c} value={f.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ex.: médico da Mel, reunião na escola" /></div>
        <div className="cp-l3">
          <div className="field"><label htmlFor="cp-d">Dia</label><input type="date" id="cp-d" value={f.data} onChange={(e) => set('data', e.target.value)} /></div>
          <div className="field"><label htmlFor="cp-i">Início</label><input type="time" id="cp-i" value={f.inicio} onChange={(e) => set('inicio', e.target.value)} /></div>
          <div className="field"><label htmlFor="cp-f">Fim</label><input type="time" id="cp-f" value={f.fim} onChange={(e) => set('fim', e.target.value)} /></div>
        </div>
        <div className="field"><label htmlFor="cp-o">Onde? <span className="small muted" style={{ fontWeight: 400 }}>(opcional)</span></label><input type="text" id="cp-o" value={f.local} onChange={(e) => set('local', e.target.value)} /></div>
        <div className="field"><label htmlFor="cp-n">Notas <span className="small muted" style={{ fontWeight: 400 }}>(opcional)</span></label><textarea id="cp-n" value={f.notas} onChange={(e) => set('notas', e.target.value)} placeholder="Levar exames, endereço, telefone…" /></div>
        <div className="navrow">
          {c ? <button type="button" className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir</button> : <span />}
          <button type="submit" className="btn pri">{c ? 'Salvar' : 'Marcar'}</button>
        </div>
      </form>
    </Sheet>
  )
}

/** Uma linha de compromisso: o quê em destaque; hora e onde embaixo, em letra pequena. */
export function LinhaCompromisso({ c, onAbrir, comDia }) {
  const d = new Date(c.data + 'T12:00')
  return (
    <button type="button" className="cp-linha" onClick={() => onAbrir(c)}>
      {comDia && <span className="cp-dia"><b className="num">{d.getDate()}</b><span>{DSEM3[d.getDay()].toLowerCase()}</span></span>}
      <span className="cp-corpo">
        <span className="cp-t">{c.titulo}</span>
        <span className="cp-m">{[horaDe(c), c.local].filter(Boolean).join(' · ')}</span>
      </span>
    </button>
  )
}

/** Folha do dia (ao tocar num dia do Mês): compromissos do dia e “+ compromisso”. */
export function DiaCompromissos({ data, onFechar }) {
  const todos = useCompromissos()
  const [abrir, setAbrir] = useState(null)
  const doDia = todos.filter((c) => c.data === data)
  if (abrir) return <EditarCompromisso c={abrir === 'novo' ? null : abrir} data={data} onFechar={() => setAbrir(null)} />
  return (
    <Sheet titulo={diaCurto(data)} onFechar={onFechar}>
      <div className="cp-lista">
        {doDia.map((c) => <LinhaCompromisso key={c.id} c={c} onAbrir={setAbrir} />)}
        {!doDia.length && <p className="small muted">Nenhum compromisso neste dia.</p>}
      </div>
      <button className="btn pri" style={{ marginTop: 12 }} onClick={() => setAbrir('novo')}><Ico n="plus" /> Compromisso neste dia</button>
    </Sheet>
  )
}

/** Compromissos de um dia, no alto da Agenda. */
export function CompromissosDoDia({ data }) {
  const todos = useCompromissos()
  const [abrir, setAbrir] = useState(null)
  const doDia = todos.filter((c) => c.data === data)
  if (!doDia.length) return null
  return (
    <div className="cp-agenda">
      {doDia.map((c) => <LinhaCompromisso key={c.id} c={c} onAbrir={setAbrir} />)}
      {abrir && <EditarCompromisso c={abrir} data={data} onFechar={() => setAbrir(null)} />}
    </div>
  )
}
