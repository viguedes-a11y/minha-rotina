// Página de Recados: anotar, ver por dia e riscar.
import { useState } from 'react'
import { EditarRecado, LinhaRecado, TIPOS_RECADO, useRecados } from '../recados'
import { Ico } from '../ui'
import { DSEM, curto, hoje, addD } from '../util'

/** Lista de recados (por dia, com filtro de tipo e os feitos), usada dentro da Entrada. */
export function ListaRecados({ onNova }) {
  const R = useRecados()
  const [tipo, setTipo] = useState('todos')
  const [abrir, setAbrir] = useState(null)
  const [verFeitos, setVerFeitos] = useState(false)
  const filtra = (l) => (tipo === 'todos' ? l : l.filter((r) => (r.tipo || 'resolver') === tipo))
  const grupo = (titulo, l, semData = false) => (filtra(l).length ? (
    <div key={titulo}>
      <h2>{titulo} <span className="aux">{filtra(l).length}</span></h2>
      <div className="listcard"><ul className="recados">{filtra(l).map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setAbrir} semData={semData} />)}</ul></div>
    </div>
  ) : null)
  // Próximos dias agrupados por data.
  const porDia = {}
  for (const r of filtra(R.proximos)) (porDia[r.data] = porDia[r.data] || []).push(r)
  const nomeDia = (d) => (d === addD(hoje(), 1) ? 'Amanhã' : `${DSEM[new Date(d + 'T12:00').getDay()]}, ${curto(d)}`)
  const vazio = !filtra(R.abertos).length

  return (
    <>
      <div className="rc-filtro">
        <div className="chips">
          {R.abertos.length > 0 && <button className="chip" aria-pressed={tipo === 'todos'} onClick={() => setTipo('todos')}>Todos <span className="small muted">{R.abertos.length}</span></button>}
          {TIPOS_RECADO.map(([k, l]) => { const n = R.abertos.filter((r) => (r.tipo || 'resolver') === k).length; return n ? <button key={k} className="chip" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{l} <span className="small muted">{n}</span></button> : null })}
        </div>
        {onNova && <button className="iconbtn rc-mais" onClick={onNova} aria-label="Nova anotação" title="Nova anotação"><Ico n="plus" s={18} /></button>}
      </div>
      {grupo('Atrasados', R.atrasados)}
      {grupo('Hoje', R.deHoje, true)}
      {Object.keys(porDia).sort().map((d) => grupo(nomeDia(d), porDia[d], true))}
      {grupo('Sem dia', R.semDia)}
      {vazio && <div className="vazio" style={{ marginTop: 16 }}>{tipo === 'todos' ? 'Nada anotado. Toque no + para anotar.' : 'Nada desse tipo.'}</div>}

      {R.feitos.length > 0 && <div style={{ marginTop: 18 }}>
        <button className="btn sm" onClick={() => setVerFeitos(!verFeitos)}>{verFeitos ? 'Esconder' : 'Ver'} feitos ({R.feitos.length})</button>
        {verFeitos && <div className="listcard" style={{ marginTop: 10 }}><ul className="recados">{R.feitos.slice(0, 40).map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setAbrir} />)}</ul></div>}
      </div>}

      {abrir && <EditarRecado r={abrir} onFechar={() => setAbrir(null)} />}
    </>
  )
}

export default ListaRecados
