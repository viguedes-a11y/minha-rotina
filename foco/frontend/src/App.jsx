import { Component, useCallback, useEffect, useState } from 'react'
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
import Padroes from './pages/Padroes'
import Pausas from './pages/Pausas'
import Projeto from './pages/Projeto'
import Listas from './pages/Listas'
import Insights from './pages/Insights'
import Cozinha, { MelhoriasCasa } from './pages/Cozinha'
import { PerguntaTempo } from './tempofeito'
import { hms, mmss, registrarCasa, registrarPomodoro, registrarTempo, useTimer } from './timer'
import { hoje as hojeIso, novoId, pomodorosDoBloco } from './util'

const ROTAS = { hoje: 'Hoje', semana: 'Semana', projetos: 'Projetos', ciclo: 'Ciclo', visao: 'Visão e metas', habitos: 'Hábitos', revisao: 'Revisão semanal', ajustes: 'Ajustes', entrada: 'Entrada', padroes: 'DRD', pausas: 'Tarefas de 10 min', refeicoes: 'Refeições', casa: 'Casa', diaadia: 'Casa', marmitas: 'Refeições', compras: 'Lista de compras', recados: 'Entrada', listas: 'Listas', insights: 'Insights' }
const PAGINAS = { hoje: Hoje, semana: Semana, projetos: Projetos, ciclo: Ciclo, visao: Visao, habitos: Habitos, revisao: Revisao, ajustes: Ajustes, entrada: Entrada, padroes: Padroes, pausas: Pausas, refeicoes: Cozinha, casa: MelhoriasCasa, diaadia: MelhoriasCasa, marmitas: Cozinha, compras: (props) => <Cozinha aba="compras" {...props} />, recados: Entrada, listas: Listas, insights: Insights }
const rotaAtual = () => { const h = location.hash.slice(1); if (h.startsWith('p-')) return 'projeto'; return ROTAS[h] ? h : 'hoje' }
PAGINAS.projeto = (props) => <Projeto key={location.hash} id={decodeURIComponent(location.hash.slice(3))} {...props} />

class Protecao extends Component {
  constructor(p) { super(p); this.state = { erro: null } }
  static getDerivedStateFromError(erro) { return { erro } }
  componentDidUpdate(prev) { if (prev.rota !== this.props.rota && this.state.erro) this.setState({ erro: null }) }
  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div className="card" style={{ marginTop: 20 }}>
        <h3>Esta tela teve um problema</h3>
        <p className="muted small">Seus dados estão salvos. Tire um print desta mensagem e mande para o Claude corrigir.</p>
        <pre className="small" style={{ whiteSpace: 'pre-wrap', background: 'var(--surface-2)', padding: 10, borderRadius: 8, overflowX: 'auto' }}>{String(this.state.erro && (this.state.erro.stack || this.state.erro.message || this.state.erro)).slice(0, 600)}</pre>
        <div className="row-actions" style={{ marginTop: 10 }}><a className="btn pri" href="#hoje" onClick={() => this.setState({ erro: null })}>Voltar ao painel</a><button className="btn" onClick={() => this.setState({ erro: null })}>Tentar de novo</button></div>
      </div>
    )
  }
}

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
  const { dados, erroCarga, pendentes, toastMsg, lista, carregar, podeDesfazer, desfazer } = useStore()
  const [rota, setRota] = useState(rotaAtual())
  const [, setHash] = useState(location.hash)
  const [mapa, setMapa] = useState(false)
  const [nova, setNova] = useState(false)
  useEffect(() => {
    const f = () => { setRota(rotaAtual()); setHash(location.hash); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const ir = (r) => { location.hash = r }

  if (!dados) {
    return <div className="carregando">{erroCarga ? <div style={{ textAlign: 'center' }}><p>{erroCarga}</p><button className="btn" onClick={carregar}>Tentar de novo</button></div> : 'Carregando…'}</div>
  }
  const Pagina = PAGINAS[rota]
  // Esperando na Entrada: o que falta organizar + recados sem dia ou atrasados.
  const entrada = lista('tarefa').filter((t) => t.entrada).length + lista('recado').filter((r) => !r.feito && (!r.data || r.data < hojeIso())).length
  const it = (k, rot) => <a key={k} className="navi" href={'#' + k} aria-current={rota === k || (k === 'projetos' && rota === 'projeto') ? 'page' : undefined}><Ico n={k} /><span>{rot || ROTAS[k]}</span></a>
  const nEntrada = dados ? entrada : 0
  const bt = (k, rot) => <a key={k} href={'#' + k} aria-current={rota === k || (k === 'projetos' && rota === 'projeto') || (k === 'entrada' && rota === 'recados') ? 'page' : undefined}><span className="bnav-ic"><Ico n={k} />{k === 'entrada' && nEntrada > 0 && <i className="bnav-n">{nEntrada}</i>}</span><span>{rot || ROTAS[k]}</span></a>
  return (
    <div className="app">
      <nav className="side" aria-label="Navegação principal">
        <div className="brand">Foco<small className="script" style={{ fontSize: 22, letterSpacing: 0, textTransform: "none", fontFamily: "var(--script)" }}>visão, metas e o dia de hoje</small></div>
        {['visao', 'ciclo', 'projetos', 'semana', 'hoje'].map((k) => it(k))}
        <div className="sep" />
        {it('habitos')}{it('revisao')}
        <a className="navi" href="#padroes" aria-current={rota === 'padroes' ? 'page' : undefined}><Ico n="semana" /><span>DRD · blocos de tempo</span></a>
        <a className="navi" href="#pausas" aria-current={rota === 'pausas' ? 'page' : undefined}><Ico n="habitos" /><span>Tarefas de 10 min</span></a>
        <a className="navi" href="#refeicoes" aria-current={['refeicoes', 'marmitas'].includes(rota) ? 'page' : undefined}><Ico n="receita" /><span>Refeições</span></a>
        <a className="navi" href="#casa" aria-current={['casa', 'diaadia'].includes(rota) ? 'page' : undefined}><Ico n="casa" /><span>Casa</span></a>
        <a className="navi" href="#insights" aria-current={rota === 'insights' ? 'page' : undefined}><Ico n="revisao" /><span>Insights</span></a>
        <a className="navi" href="#listas" aria-current={rota === 'listas' ? 'page' : undefined}><Ico n="lista" /><span>Listas</span></a>
        <a className="navi" href="#compras" aria-current={rota === 'compras' ? 'page' : undefined}><Ico n="compras" /><span>Lista de compras</span></a>
        <a className="navi" href="#entrada" aria-current={rota === 'entrada' ? 'page' : undefined}><Ico n="entrada" /><span>Entrada · recados</span><span className="cnt">{entrada}</span></a>
        <button className="btn pri newbtn" onClick={() => setNova(true)}><Ico n="plus" /> Nova tarefa</button>
        <button className="navi" onClick={() => setMapa(true)}><Ico n="map" /><span>Mapa da hierarquia</span></button>
        <div className="foot">{it('ajustes', 'Ajustes e backup')}</div>
      </nav>
      <main><div className={'wrap' + (rota === 'semana' ? ' wide' : rota === 'hoje' ? ' painel-wrap' : '')}><Protecao rota={rota}><Pagina ir={ir} onMapa={() => setMapa(true)} onSair={onSair} /></Protecao></div></main>
      <nav className="bnav" aria-label="Navegação">
        {bt('hoje')}{bt('semana')}
        <button className="fab" onClick={() => setNova(true)} aria-label="Nova tarefa"><Ico n="plus" /></button>
        {bt('entrada', 'Entrada')}{bt('projetos')}
      </nav>
      {pendentes > 0 && <div className="sync" role="status">Salvando…</div>}
      <PilulaTimer oculta={rota === 'pausas' || rota === 'hoje'} />
      {mapa && <Mapa onFechar={() => setMapa(false)} ir={ir} />}
      <PerguntaTempo />
      {nova && <NovaTarefa onFechar={() => setNova(false)} />}
      {(toastMsg || podeDesfazer) && <div className="toast-linha">
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
        {podeDesfazer && <button className="desfazer" onClick={desfazer} aria-label="Desfazer a última mudança">↶ Desfazer</button>}
      </div>}
    </div>
  )
}

function PilulaTimer({ oculta }) {
  const { lista, mudar, criar, lote } = useStore()
  const tarefas = lista('tarefa')
  useEffect(() => {
    registrarTempo((id, min, pomoRef, inicioMs) => {
      const t = tarefas.find((x) => x.id === id)
      if (!t) return
      // O que foi executado fica registrado no horário em que realmente aconteceu (início da sessão).
      // Não muda o planejado: a Agenda mostra a sessão como “⏱ fez …” naquele horário.
      const d0 = new Date(inicioMs || Date.now() - min * 60000)
      const data = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0')
      const ini = d0.getHours() * 60 + d0.getMinutes()
      lote([
        { op: 'mudar', tipo: 'tarefa', id, dados: { tempoGasto: (t.tempoGasto || 0) + min } },
        { op: 'criar', tipo: 'sessao', id: novoId(), dados: { projetoId: t.projetoId || '', tarefaId: id, data, min, inicio: ini, origem: 'foco', pomoRef: pomoRef || '', nota: '', criadoEm: new Date().toISOString() } },
      ])
    })
    // Tarefa de 10 min terminada: entra no dia (se não estava) e fica feita.
    registrarCasa((id, min) => {
      const d = new Date()
      const data = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      const dia = lista('pausa_dia').find((x) => x.id === data)
      const sel = (dia && dia.selecionadas) || [], feitas = (dia && dia.feitas) || []
      const tempos = (dia && dia.tempos) || {}
      const dados = { selecionadas: sel.includes(id) ? sel : [...sel, id], feitas: feitas.includes(id) ? feitas : [...feitas, id], tempos: { ...tempos, [id]: (feitas.includes(id) ? tempos[id] || 0 : 0) + (min || 0) } }
      if (dia) mudar('pausa_dia', data, dados); else criar('pausa_dia', { id: data, ...dados })
    })
    // Pomodoro do DRD terminado: marca como feito e passa para o próximo do mesmo bloco.
    registrarPomodoro(({ blocoId, i }) => {
      const b = lista('bloco').find((x) => x.id === blocoId)
      if (!b) return null
      const pomos = b.pomos || {}
      mudar('bloco', blocoId, { pomos: { ...pomos, [i]: { ...(pomos[i] || {}), feito: true } } })
      const prox = pomodorosDoBloco(b)[i + 1]
      if (!prox) return null
      const tid = (pomos[i + 1] || {}).tarefaId
      const t = tid ? tarefas.find((x) => x.id === tid && !x.feita) : null
      return { pomo: { blocoId, i: i + 1, data: b.data, ini: prox.inicio, fim: prox.fim }, tarefa: t ? { id: t.id, titulo: t.titulo } : null }
    })
  })
  const t = useTimer('', true)
  const crono = t.modo === 'cronometro'
  const tempo = crono ? hms(t.corrido) : mmss(t.resta)
  const nomeFase = t.fase === 'trabalho' ? (t.tarefaTitulo || 'foco') : t.fase === 'casa' ? 'tarefa de casa' : 'pausa'
  useEffect(() => { document.title = t.rodando ? `${tempo} · ${nomeFase}` : t.terminou ? '✓ Terminou · Foco' : 'Foco' })
  // Mantém a tela acesa enquanto o timer corre (assim o alarme toca na hora).
  useEffect(() => {
    if (!t.rodando || t.pausadoEm || !('wakeLock' in navigator)) return undefined
    let trava = null
    const pedir = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((w) => { trava = w }).catch(() => {}) }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => { document.removeEventListener('visibilitychange', pedir); try { trava && trava.release() } catch { /* já solta */ } }
  }, [t.rodando, t.pausadoEm])
  if (oculta) return null
  if (!t.rodando && t.terminou) return <a className="tpill fim" href="#hoje">✓ <b>{t.terminou === 'trabalho' ? 'Foco concluído' : t.terminou === 'casa' ? 'Tarefa de casa feita' : 'Pausa terminou'}</b> · escolher o próximo</a>
  if (!t.rodando) return null
  return <a className={'tpill ' + (t.fase !== 'trabalho' ? 'casa' : '')} href="#hoje">⏱ <b className="num">{tempo}</b> {nomeFase}{t.pausadoEm ? ' · pausado' : ''}</a>
}
