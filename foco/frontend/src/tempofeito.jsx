// Ao concluir uma tarefa sem ter usado o timer: “Levou quanto?” — o tempo entra nas horas da tarefa
// (sessão “manual” no horário em que foi concluída).
import { useEffect, useState } from 'react'
import { useStore } from './store'
import { Sheet } from './ui'
import { fmtMin, novoId } from './util'

export function PerguntaTempo() {
  const { lista, lote, toast } = useStore()
  const [id, setId] = useState(null)
  const [outro, setOutro] = useState('')
  useEffect(() => {
    const f = (e) => { setId(e.detail && e.detail.id); setOutro('') }
    window.addEventListener('foco-quanto-tempo', f)
    return () => window.removeEventListener('foco-quanto-tempo', f)
  }, [])
  const t = id ? lista('tarefa').find((x) => x.id === id) : null
  if (!t) return null
  function contar(min) {
    const m = Math.round(+min || 0)
    if (m > 0) {
      const d = new Date()
      const data = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      lote([
        { op: 'mudar', tipo: 'tarefa', id: t.id, dados: { tempoGasto: (t.tempoGasto || 0) + m } },
        { op: 'criar', tipo: 'sessao', id: novoId(), dados: { projetoId: t.projetoId || '', tarefaId: t.id, data, min: m, inicio: Math.max(0, d.getHours() * 60 + d.getMinutes() - m), origem: 'manual', pomoRef: '', nota: '', criadoEm: d.toISOString() } },
      ])
      toast(fmtMin(m) + ' em “' + t.titulo + '”')
    }
    setId(null)
  }
  return (
    <Sheet titulo="Levou quanto tempo?" onFechar={() => setId(null)}>
      <p className="small muted" style={{ marginTop: -6 }}>“{t.titulo}” ficou feita. Quer contar o tempo nas horas{t.estimativa ? ` (estimado: ${fmtMin(t.estimativa)})` : ''}?</p>
      <div className="tempo-ops">{[10, 15, 30, 45, 60, 90, 120].map((m) => <button key={m} className="chip" onClick={() => contar(m)}>{fmtMin(m)}</button>)}</div>
      <form className="tempo-outro" onSubmit={(e) => { e.preventDefault(); contar(outro) }}>
        <input type="text" inputMode="numeric" value={outro} onChange={(e) => setOutro(e.target.value)} placeholder="Outro (min)" aria-label="Outro tempo em minutos" />
        <button className="btn sm" type="submit">Contar</button>
      </form>
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} onClick={() => setId(null)}>Não contar</button>
    </Sheet>
  )
}
