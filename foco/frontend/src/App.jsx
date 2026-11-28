import { useCallback, useEffect, useState } from 'react'
import { api, getToken, setToken } from './api'
import { StoreProvider, useStore } from './store'
import { Ico, Mapa, NovaTarefa } from './ui'
import Hoje from './pages/Hoje'
import Semana from './pages/Semana'
import Projetos from './pages/Projetos'
import Ciclo from './pages/Ciclo'
import Visao from './pages/Visao'
import Habitos from './pages/Habitos'
import Revisao from './pages/Revisao'
import Ajustes from './pages/Ajustes'
import Entrada from './pages/Entrada'

const ROTAS = { hoje: 'Hoje', semana: 'Semana', projetos: 'Projetos', ciclo: 'Ciclo', visao: 'Visão e metas', habitos: 'Hábitos', revisao: 'Revisão semanal', ajustes: 'Ajustes', entrada: 'Caixa de entrada' }
const PAGINAS = { hoje: Hoje, semana: Semana, projetos: Projetos, ciclo: Ciclo, visao: Visao, habitos: Habitos, revisao: Revisao, ajustes: Ajustes, entrada: Entrada }
const rotaAtual = () => { const h = location.hash.slice(1); return ROTAS[h] ? h : 'hoje' }

export default function App() {
  const [token, setTk] = useState(getToken())
  const sair = useCallback(() => { setToken(''); setTk('') }, [])
  if (!token) return <Login onEntrar={(t) => { setToken(t); setTk(t) }} />
  return <StoreProvider aoSair={sair}><Casca onSair={sair} /></StoreProvider>
}

function Login({ onEntrar }) {
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  async function entrar(e) {
    e.preventDefault()
    setIndo(true); setErro('')
    try { onEntrar(await api.login(senha)) } catch (er) { setErro(er.message) } finally { setIndo(false) }
  }
  return (
    <div className="login">
      <form className="box" onSubmit={entrar}>
        <img src="/fotos/mar.jpg" alt="" />
        <h1 style={{ margin: '6px 0 0' }}>Foco</h1>
        <p className="q">Onde quero chegar, e o que faço hoje.</p>
        <input type="password" id="senha" autoComplete="current-password" placeholder="Sua senha" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus aria-label="Senha" />
        <button className="btn pri" style={{ justifyContent: 'center' }} disabled={indo}>{indo ? 'Entrando…' : 'Entrar'}</button>
        <div className="err" role="alert">{erro}</div>
      </form>
    </div>
  )
}

function Casca({ onSair }) {
  const { dados, erroCarga, pendentes, toastMsg, lista, carregar } = useStore()
  const [rota, setRota] = useState(rotaAtual())
  const [mapa, setMapa] = useState(false)
  const [nova, setNova] = useState(false)
  useEffect(() => {
    const f = () => { setRota(rotaAtual()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const ir = (r) => { location.hash = r }

  if (!dados) {
    return <div className="carregando">{erroCarga ? <div style={{ textAlign: 'center' }}><p>{erroCarga}</p><button className="btn" onClick={carregar}>Tentar de novo</button></div> : 'Carregando…'}</div>
  }
  const Pagina = PAGINAS[rota]
  const entrada = lista('tarefa').filter((t) => t.entrada).length
  const it = (k, rot) => <a key={k} className="navi" href={'#' + k} aria-current={rota === k ? 'page' : undefined}><Ico n={k} /><span>{rot || ROTAS[k]}</span></a>
  const bt = (k, rot) => <a key={k} href={'#' + k} aria-current={rota === k ? 'page' : undefined}><Ico n={k} /><span>{rot || ROTAS[k]}</span></a>
  return (
    <div className="app">
      <nav className="side" aria-label="Navegação principal">
        <div className="brand">Foco<small className="script" style={{ fontSize: 22, letterSpacing: 0, textTransform: "none", fontFamily: "var(--script)" }}>visão, metas e o dia de hoje</small></div>
        {['visao', 'ciclo', 'projetos', 'semana', 'hoje'].map((k) => it(k))}
        <div className="sep" />
        {it('habitos')}{it('revisao')}
        <a className="navi" href="#entrada" aria-current={rota === 'entrada' ? 'page' : undefined}><Ico n="entrada" /><span>Caixa de entrada</span><span className="cnt">{entrada}</span></a>
        <button className="btn pri newbtn" onClick={() => setNova(true)}><Ico n="plus" /> Nova tarefa</button>
        <button className="navi" onClick={() => setMapa(true)}><Ico n="map" /><span>Mapa da hierarquia</span></button>
        <div className="foot">{it('ajustes', 'Ajustes e backup')}</div>
      </nav>
      <main><div className={'wrap' + (rota === 'semana' ? ' wide' : rota === 'hoje' ? ' painel-wrap' : '')}><Pagina ir={ir} onMapa={() => setMapa(true)} onSair={onSair} /></div></main>
      <nav className="bnav" aria-label="Navegação">
        {bt('hoje')}{bt('semana')}
        <button className="fab" onClick={() => setNova(true)} aria-label="Nova tarefa"><Ico n="plus" /></button>
        {bt('projetos')}{bt('visao', 'Visão')}
      </nav>
      {pendentes > 0 && <div className="sync" role="status">Salvando…</div>}
      {mapa && <Mapa onFechar={() => setMapa(false)} ir={ir} />}
      {nova && <NovaTarefa onFechar={() => setNova(false)} />}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  )
}
