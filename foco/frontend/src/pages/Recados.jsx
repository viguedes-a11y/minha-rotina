// Página de Recados: anotar, ver por dia e riscar.
import { useState } from 'react'
import { Head } from '../ui'
import { EditarRecado, FormRecado, LinhaRecado, TIPOS_RECADO, useRecados } from '../recados'
import { DSEM, curto, hoje, addD } from '../util'

export default function Recados({ onMapa }) {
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
      <Head eyebrow="Dia a dia" titulo="Recados" q="Ligar, agendar, comprar, pagar, resolver" onMapa={onMapa} foto="recados" />
      <div className="card" style={{ marginBottom: 6 }}><FormRecado autoFocus={false} /></div>
      {R.abertos.length > 0 && (
        <div className="chips" style={{ marginTop: 14 }}>
          <button className="chip" aria-pressed={tipo === 'todos'} onClick={() => setTipo('todos')}>Todos <span className="small muted">{R.abertos.length}</span></button>
          {TIPOS_RECADO.map(([k, l]) => { const n = R.abertos.filter((r) => (r.tipo || 'resolver') === k).length; return n ? <button key={k} className="chip" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{l} <span className="small muted">{n}</span></button> : null })}
        </div>
      )}
      {grupo('Atrasados', R.atrasados)}
      {grupo('Hoje', R.deHoje, true)}
      {Object.keys(porDia).sort().map((d) => grupo(nomeDia(d), porDia[d], true))}
      {grupo('Sem dia', R.semDia)}
      {vazio && <div className="vazio" style={{ marginTop: 16 }}>Nenhum recado {tipo === 'todos' ? 'aberto' : 'desse tipo'}. Anote acima o que for rápido e não for de projeto.</div>}

      {R.feitos.length > 0 && <div style={{ marginTop: 18 }}>
        <button className="btn sm" onClick={() => setVerFeitos(!verFeitos)}>{verFeitos ? 'Esconder' : 'Ver'} feitos ({R.feitos.length})</button>
        {verFeitos && <div className="listcard" style={{ marginTop: 10 }}><ul className="recados">{R.feitos.slice(0, 40).map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setAbrir} />)}</ul></div>}
      </div>}

      <p className="small muted" style={{ marginTop: 22 }}>
        Os recados de hoje aparecem no painel de Hoje. Para resolver vários de uma vez, inclua um bloco do tipo <b>Recados</b> no seu <a href="#padroes">DRD</a>:
        dentro dele aparecem os recados do dia, sem pomodoro. Compras de mercado continuam na <a href="#compras">Lista de compras</a>.
      </p>
      {abrir && <EditarRecado r={abrir} onFechar={() => setAbrir(null)} />}
    </>
  )
}
