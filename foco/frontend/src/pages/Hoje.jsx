import { CompromissosDoDia } from '../compromissos'
import { BolhaVisao } from '../bolhas'
import { ContasDoDia } from '../contas'
import { MetasDoDia } from '../metasdia'
import { useState } from 'react'
import { BotaoFocar, TimerAnel } from '../foco'
import { acoes, pausaPreferida } from '../timer'
import { EditarPomodoro, ListaPomodoros, Numeros, OndeFoi, PontosTarefa, ProximosDias, SemanaFoco, UltimasSessoes, pomodoroAgora, usePomodorosDoDia } from './MeuDia'
import { usePausasDoDia } from './Pausas'
import { CartaoRecados } from '../recados'
import { Bolhas } from '../bolhas'
import { RevisaoDoDia } from './Insights'
import { RefeicoesHoje } from './Cozinha'
import { Copos, ehContagem, planejadoEm } from './Habitos'
import { useStore } from '../store'
import { EditarTarefa, FotoBotao, Head, Ico, Img, NovaTarefa, Seg, Sheet, TaskRow, Confirmar, useTarefa, corBloco, OpcoesBloco, valorBloco, lerValorBloco, SecFoto } from '../ui'
import { AREAS, addD, aPlanejar, cicloAtual, curto, dur, fimCiclo, fmtMin, hhmm, hoje, longo, minutosAgora, rotuloSemana, saudacao, segunda, somaEstimativa, tarefasDoDia, feitaEm, novoId, porPrio, RITMO, pomodorosDoBloco, usaPomodoro } from '../util'

const PX = 1.2

export default function Hoje({ onMapa, ir }) {
  const { lista, um, mudar, criar, lote, toast } = useStore()
  const [data, setData] = useState(hoje())
  const [editando, setEditando] = useState(null)
  const [nova, setNova] = useState(false)
  const tarefas = lista('tarefa')
  const doDia = tarefasDoDia(tarefas, data)
  const pri = doDia.filter((t) => t.prioridade && !t.recorrencia)
  const outras = doDia.filter((t) => !(t.prioridade && !t.recorrencia)).sort((a, b) => Number(feitaEm(a, data)) - Number(feitaEm(b, data)) || porPrio(a, b))
  const ehHoje = data === hoje()
  const atrasadas = ehHoje ? tarefas.filter((t) => !t.recorrencia && !t.entrada && t.data && t.data < data && !t.feita) : []
  const visao = um('visao', 'principal')
  const c = cicloAtual(lista('ciclo'), data)
  const revisada = lista('revisao').some((r) => r.semana === segunda(data))
  const dow = new Date(data + 'T12:00').getDay()

  const prio = pri.length
  const minutosDia = somaEstimativa(doDia.filter((t) => !feitaEm(t, data)))
  const { slots: slotsHoje } = usePomodorosDoDia(hoje())
  const agora = pomodoroAgora(slotsHoje)
  const { slots } = usePomodorosDoDia(data)
  const [aba, setAba] = useState(null)
  const temBlocos = lista('bloco').some((b) => b.data === data)
  const abaAtual = aba || (temBlocos ? 'pomodoros' : 'tarefas')
  const [pomo, setPomo] = useState(null)
  const [editarBloco, setEditarBloco] = useState(null)
  const [novoBlocoDia, setNovoBlocoDia] = useState(null)
  function abrirNovoBloco() {
    const bl = lista('bloco').filter((x) => x.data === data).sort((x, y) => x.inicio - y.inicio)
    let ini = data === hoje() ? Math.ceil(minutosAgora() / 15) * 15 : 9 * 60
    for (const x of bl) { if (x.fim <= ini) continue; if (x.inicio - ini >= 60) break; ini = Math.max(ini, x.fim) }
    ini = Math.min(ini, 23 * 60)
    setNovoBlocoDia({ data, inicio: ini, fim: Math.min(ini + 60, 24 * 60 - 1) })
  }
  const padroes = lista('padrao').sort((x, y) => (y.principal ? 1 : 0) - (x.principal ? 1 : 0)).filter((p) => ((p.dias || {})[String(dow)] || []).length)
  function aplicarPadrao(p) {
    lote(((p.dias || {})[String(dow)] || []).map((x) => ({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { nome: x.nome, area: x.area ?? null, projetoId: x.projetoId || '', ...(x.pomodoro != null ? { pomodoro: x.pomodoro } : {}), inicio: x.inicio, fim: x.fim, data, tarefas: [], feito: false } })))
    toast('DRD “' + p.nome + '” aplicado neste dia')
  }
  const irPara = (a) => { setAba(a); setTimeout(() => document.querySelector('.meudia')?.scrollIntoView({ behavior: 'smooth' }), 50) }
  const extraTarefa = (t) => <><PontosTarefa t={t} />{ehHoje && <BotaoFocar t={t} />}</>

  return (
    <>
      <div className="data-topo dia-topo">
        <button className="iconbtn dia-seta" onClick={() => setData(addD(data, -1))} aria-label="Dia anterior"><Ico n="left" /></button>
        <button type="button" className={'dia-tit' + (ehHoje ? ' hoje' : '')} onClick={() => setData(hoje())} disabled={ehHoje} title={ehHoje ? '' : 'Voltar a hoje'} aria-live="polite">{longo(data)}</button>
        <button className="iconbtn dia-seta" onClick={() => setData(addD(data, 1))} aria-label="Próximo dia"><Ico n="right" /></button>
        <button className="rbtn only-m dia-mapa" onClick={onMapa} aria-label="Abrir mapa e outras telas"><Ico n="map" /></button>
      </div>
      <div className="hello" style={{ marginBottom: 30 }}>
        {c.ciclo ? <MetasCiclo ciclo={c.ciclo} /> : (
          <div className="foto"><Img src={(visao && visao.fotoPainel) || '/fotos/valencia.jpg'} />
            <span className="fotoswap"><FotoBotao icone onFoto={(u) => (visao ? mudar('visao', 'principal', { fotoPainel: u }) : criar('visao', { id: 'principal', fotoPainel: u }))} /></span></div>)}
        <div className="txt">
          <div className="oi-linha">
            <div className="oi">{saudacao()} <span style={{ fontSize: 20, color: 'var(--ink-2)' }}>♡</span></div>
            <BolhaVisao />
          </div>
          <div className="dchips">
            <a className="dchip link" href="#ciclo" title="Abrir o ciclo">
              <span className="dl">Ciclo atual</span>
              <b>{c.ciclo ? rotuloSemana(c) : c.proximo ? 'começa ' + curto(c.proximo.inicio) : 'nenhum'}</b>
              <span>{c.ciclo ? 'até ' + curto(fimCiclo(c.ciclo)) : 'ver ciclos'} ›</span>
            </a>
            <button className="dchip link" onClick={() => irPara('tarefas')}>
              <span className="dl">Prioridades</span><b>{prio} de 3</b><span>ver lista ›</span>
            </button>
            <button className="dchip link" onClick={() => irPara('blocos')}>
              <span className="dl">Tempo planejado</span><b>{fmtMin(minutosDia) || '0 min'}</b><span>ver o dia ›</span>
            </button>
          </div>
        </div>
      </div>
      <div className="md-topo">
        <span className="script md-titulo">meu dia <em>em foco</em></span>
      </div>
      <div className="card metas-dia-hoje"><MetasDoDia data={data} titulo={ehHoje ? 'Metas de hoje' : 'Metas do dia'} /></div>
      <Numeros data={data} />
      <Bolhas />

      <div className="meudia">
        <section className="md-c">
          {ehHoje ? <TimerAnel agora={agora} aoEscolherPomodoro={setPomo} />
            : <div className="card md-outro"><span className="small muted">Você está planejando {longo(data).toLowerCase()}.</span><button className="btn sm" onClick={() => setData(hoje())}>Voltar para hoje</button></div>}
          {slots.length > 0 && <Ciclos slots={slots} />}
          <div className="so-largo"><UltimasSessoes data={data} /></div>
        </section>

        <section className="md-c">
          <div className="toolbar" style={{ marginTop: 0 }}><Seg itens={[['pomodoros', 'Agenda'], ['tarefas', 'Tarefas'], ['blocos', 'Linha do tempo']]} valor={abaAtual} onChange={setAba} /></div>
          {abaAtual === 'pomodoros' ? <ListaPomodoros data={data} onAbrir={setPomo} onEditarBloco={setEditarBloco} onNovoBloco={abrirNovoBloco} onAplicar={aplicarPadrao} padroes={padroes} onAbrirTarefa={setEditando} />
            : abaAtual === 'tarefas' ? (
              <>
                <CompromissosDoDia data={data} />
                <ContasDoDia data={data} />
                <h2 id="prioridades" style={{ marginTop: 4 }}>Prioridades <span className="aux">{pri.length} de 3{somaEstimativa(pri) ? ' · ' + fmtMin(somaEstimativa(pri)) : ''}</span></h2>
                {pri.length ? <ul className="tasks pri-cards">{pri.map((t) => <TaskRow key={t.id} t={t} data={data} estrela todasDoDia={doDia} onAbrir={setEditando} extra={extraTarefa(t)} />)}</ul>
                  : <p className="muted small">Toque na estrela de uma tarefa para torná-la prioridade. No máximo 3 por dia.</p>}
                <h2>{ehHoje ? 'Também hoje' : 'Também neste dia'}</h2>
                {outras.length ? <div className="listcard"><ul className="tasks">{outras.map((t) => <TaskRow key={t.id} t={t} data={data} estrela todasDoDia={doDia} onAbrir={setEditando} extra={extraTarefa(t)} />)}</ul></div>
                  : <div className="vazio">Nada mais planejado.<button className="btn sm" onClick={() => setNova(true)}><Ico n="plus" /> Adicionar tarefa</button></div>}
                {atrasadas.length > 0 && <>
                  <h2>Atrasadas <span className="aux">{atrasadas.length}</span></h2>
                  <div className="listcard"><ul className="tasks">{atrasadas.map((t) => <TaskRow key={t.id} t={t} data={t.data} mostrarAtraso onAbrir={setEditando}
                    extra={<button className="btn sm" onClick={() => mudar('tarefa', t.id, { data: hoje() })}>Fazer hoje</button>} />)}</ul></div>
                </>}
              </>
            ) : <LinhaDoTempo data={data} doDia={doDia} />}
          {(dow === 0 || dow === 6) && ehHoje && !revisada && (
            <div className="notice" style={{ marginTop: 16 }}><Img className="ph" src="/fotos/caneta.jpg" /><div className="t"><b style={{ fontWeight: 600 }}>Revisão semanal</b><div className="small muted">Feche a semana e planeje a próxima. Uns 25 minutos.</div></div><button className="btn sm" onClick={() => ir('revisao')}>Começar</button></div>
          )}
        </section>

        <section className="md-c">
          <div className="md-recados"><CartaoRecados data={data} /></div>
          <Cuidados data={data} recorrentes={doDia.filter((t) => t.recorrencia)} />
          <PausasHoje data={data} />
          <RefeicoesHoje data={data} />
          <div className="so-celular"><UltimasSessoes data={data} /></div>
          <OndeFoi data={data} />
          <SemanaFoco data={data} />
          <ProximosDias onDia={(d) => { setData(d); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          <RevisaoDoDia key={data} data={data} />
        </section>
      </div>

      <div className="painel md-baixo">
        <div className="col">
          <SecFoto chave="sec-lembrete"><h2>Lembrete do dia</h2></SecFoto>
          <Lembrete data={data} />
        </div>

        <aside className="col">
          <Mural visao={visao} />
          <p className="script mural-cap">foco no que importa ♡</p>
          <Marcos />
        </aside>
      </div>
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
      {nova && <NovaTarefa onFechar={() => setNova(false)} padrao={{ quando: ehHoje ? 'hoje' : 'data', data }} />}
      {pomo && <EditarPomodoro s={pomo} onFechar={() => setPomo(null)} />}
      {editarBloco && <EditarBloco b={lista('bloco').find((x) => x.id === editarBloco)} onFechar={() => setEditarBloco(null)} />}
      {novoBlocoDia && <EditarBloco novo={novoBlocoDia} onFechar={() => setNovoBlocoDia(null)} />}
    </>
  )
}

const AFIRMACOES = [
  'Pequenos passos também são progresso.',
  'Um projeto de cada vez, até o fim.',
  'Feito com calma é melhor que perfeito.',
  'Descansar também faz parte do plano.',
  'Escolher também é deixar ir.',
  'Eu confio no meu ritmo.',
  'O que eu cuido, floresce.',
]
const MURAL_PADRAO = ['/fotos/flores.jpg', '/fotos/vela.jpg', '/fotos/cha.jpg', '/fotos/casa.jpg', '/fotos/mar.jpg', '/fotos/vasos.jpg', '/fotos/notas.jpg', '/fotos/quarto.jpg', '/fotos/cafe.jpg']

function Lembrete({ data }) {
  const { um, criar, mudar } = useStore()
  const [editar, setEditar] = useState(false)
  const cfg = um('config', 'lembretes') || {}
  const frases = cfg.frases && cfg.frases.length ? cfg.frases : AFIRMACOES
  const doDia = (cfg.porDia || {})[data]
  const frase = doDia || frases[Math.floor(new Date(data + 'T12:00').getTime() / 86400000) % frases.length]
  const salvar = (dados) => (um('config', 'lembretes') ? mudar('config', 'lembretes', dados) : criar('config', { id: 'lembretes', frases: AFIRMACOES, porDia: {}, ...dados }))
  return (
    <>
      <div className="affirm" style={{ position: 'relative' }}>
        <p>{frase}</p><span className="heart">♡</span>
        <button className="swap mini" style={{ position: 'absolute', right: 8, bottom: 8 }} onClick={() => setEditar(true)} aria-label="Trocar a frase" title="Trocar a frase"><Ico n="pen" s={12} /></button>
      </div>
      {editar && <EditarLembrete data={data} frase={frase} doDia={doDia} frases={frases} porDia={cfg.porDia || {}} salvar={salvar} onFechar={() => setEditar(false)} />}
    </>
  )
}

function EditarLembrete({ data, frase, doDia, frases, porDia, salvar, onFechar }) {
  const [texto, setTexto] = useState(frase)
  const [lista, setLista] = useState(frases)
  const [nova, setNova] = useState('')
  function guardar() {
    const pd = { ...porDia }
    const t = texto.trim()
    if (t && t !== frase) pd[data] = t
    salvar({ frases: lista.length ? lista : AFIRMACOES, porDia: pd })
    onFechar()
  }
  return (
    <Sheet titulo="Lembrete do dia" onFechar={onFechar}>
      <div className="field"><label htmlFor="lb-t">Frase de {curto(data)}</label>
        <textarea id="lb-t" className="ed serif" value={texto} onChange={(e) => setTexto(e.target.value)} />
        {doDia && <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => { const pd = { ...porDia }; delete pd[data]; salvar({ porDia: pd }); onFechar() }}>Voltar para a frase da lista</button>}
      </div>
      <div className="field"><label>Minhas frases <span className="small muted" style={{ fontWeight: 400 }}>· uma por dia, em rodízio</span></label>
        <ul className="subtasks">{lista.map((f, i) => (
          <li key={i}><button type="button" className="tlink" style={{ flex: 1, fontSize: 14 }} onClick={() => setTexto(f)} title="Usar hoje">{f}</button>
            <button type="button" className="iconbtn" onClick={() => setLista(lista.filter((_, j) => j !== i))} aria-label="Remover frase"><Ico n="trash" s={15} /></button></li>
        ))}</ul>
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <input type="text" value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova frase" aria-label="Nova frase"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (nova.trim()) { setLista([...lista, nova.trim()]); setNova('') } } }} />
          <button type="button" className="btn sm" onClick={() => { if (nova.trim()) { setLista([...lista, nova.trim()]); setNova('') } }}>Adicionar</button>
        </div>
        <span className="sub">Toque numa frase da lista para usá-la hoje.</span>
      </div>
      <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={guardar}>Salvar</button></div>
    </Sheet>
  )
}

function Mural({ visao }) {
  const { mudar } = useStore()
  const [editar, setEditar] = useState(false)
  const fotos = (visao && visao.mural && visao.mural.length ? visao.mural : MURAL_PADRAO).slice(0, 9)
  const salvar = (lista) => mudar('visao', 'principal', { mural: lista })
  return (
    <>
      <h2>Mural {editar
        ? <button className="aux tlink" style={{ marginLeft: 'auto', textDecoration: 'underline' }} onClick={() => setEditar(false)}>Pronto</button>
        : <button className="iconbtn lapis-sec" style={{ marginLeft: 'auto' }} onClick={() => setEditar(true)} aria-label="Editar mural" title="Editar mural"><Ico n="pen" s={14} /></button>}</h2>
      <div className="mural">
        {fotos.map((u, i) => (
          <div key={i + u} className="mural-item">
            <Img src={u} />
            {editar && <span className="mural-lapis"><FotoBotao icone rotulo="Trocar esta foto" onFoto={(nova) => salvar(fotos.map((x, j) => (j === i ? nova : x)))} /></span>}
            {editar && <button className="iconbtn mural-x" onClick={() => salvar(fotos.filter((_, j) => j !== i))} aria-label="Tirar esta foto do mural"><Ico n="trash" s={14} /></button>}
          </div>
        ))}
        {editar && fotos.length < 9 && <div className="mural-item add"><FotoBotao rotulo="Adicionar" onFoto={(nova) => salvar([...fotos, nova])} /></div>}
      </div>
    </>
  )
}

function PausasHoje({ data }) {
  const P = usePausasDoDia(data)
  return (
    <>
      <SecFoto chave="sec-10min"><h2>Tarefas de 10 min <span className="aux">{P.sel.filter((x) => P.feitas.includes(x.id)).length} de {P.sel.length}{P.minutos ? ' · ' + fmtMin(P.minutos) : ''}</span></h2></SecFoto>
      {P.sel.length ? (
        <ul className="log">{P.sel.map((x) => { const f = P.feitas.includes(x.id); return (
          <li key={x.id}><span className="n" style={{ textDecoration: f ? 'line-through' : 'none', color: f ? 'var(--ink-3)' : undefined }}>{x.nome}</span>
            {!f && data === hoje() && <button className="iconbtn" onClick={() => { acoes.seguir('casa', pausaPreferida(), x); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-label={'Começar ' + x.nome + ' (' + pausaPreferida() + ' min)'} title={'Começar ' + pausaPreferida() + ' min'}><Ico n="play" /></button>}
            <button className={`rchk ${f ? 'v2' : ''}`} onClick={() => P.alternar(x.id)} aria-label={'Feito: ' + x.nome}>{f && <Ico n="check" s={11} />}</button></li>) })}
          <li><a className="small" href="#pausas">Escolher tarefas ›</a></li></ul>
      ) : <div className="vazio" style={{ padding: 12 }}><a className="btn sm" href="#pausas"><Ico n="plus" /> Escolher as tarefas de 10 min de hoje</a></div>}
    </>
  )
}

function Cuidados({ data, recorrentes }) {
  const { lista, criar, remover } = useStore()
  const { alternar } = useTarefa()
  const habitos = lista('habito').filter((h) => h.ativo !== false && planejadoEm(h, data)).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
  const regs = {}
  for (const r of lista('registro_habito')) if (r.data === data) regs[r.habitoId] = r.valor || 0
  if (!habitos.length && !recorrentes.length) return null
  function ciclar(h) {
    const v = ((regs[h.id] || 0) + 1) % 3
    const id = h.id + '_' + data
    v === 0 ? remover('registro_habito', id) : criar('registro_habito', { id, habitoId: h.id, data, valor: v })
  }
  return (
    <>
      <SecFoto chave="sec-habitos"><h2>Hábitos e cuidados <span className="aux"><a href="#habitos">painel ›</a></span></h2></SecFoto>
      <ul className="log">
        {habitos.map((h) => { const v = regs[h.id] || 0; if (ehContagem(h)) return (
          <li key={h.id} className="li-copos"><span className="n">{h.nome}</span><Copos h={h} data={data} /></li>); return (
          <li key={h.id}><span className="n">{h.nome}</span><button className={`rchk v${v}`} onClick={() => ciclar(h)} aria-label={`${h.nome}: ${['não feito', 'parcial', 'feito'][v]}`}>{v === 2 ? <Ico n="check" s={11} /> : v === 1 ? '½' : ''}</button></li>) })}
        {recorrentes.map((t) => { const f = feitaEm(t, data); return (
          <li key={t.id}><span className="n">{t.titulo}</span><button className={`rchk ${f ? 'v2' : ''}`} onClick={() => alternar(t, data)} aria-label={'Concluir: ' + t.titulo}>{f && <Ico n="check" s={11} />}</button></li>) })}
      </ul>
    </>
  )
}

function Marcos() {
  const { lista } = useStore()
  const ms = lista('marco').filter((m) => m.data >= hoje()).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(0, 4)
  if (!ms.length) return null
  return (
    <>
      <SecFoto chave="sec-marcos"><h2>Próximos marcos</h2></SecFoto>
      <ul className="log">{ms.map((m) => <li key={m.id}><span className="n">{m.titulo}</span><span className="small muted num">{curto(m.data)}</span></li>)}</ul>
    </>
  )
}

function LinhaDoTempo({ data, doDia }) {
  const { lista, criar, mudar, remover, lote, toast, um } = useStore()
  const [sel, setSel] = useState(null)
  const [cascata, setCascata] = useState(true)
  const [editar, setEditar] = useState(null)
  const [conf, setConf] = useState(null)
  const blocos = lista('bloco').filter((b) => b.data === data).sort((a, b) => a.inicio - b.inicio)
  const padroes = lista('padrao').sort((x, y) => (y.principal ? 1 : 0) - (x.principal ? 1 : 0))
  const doPadrao = (p) => (p.dias || {})[String(new Date(data + 'T12:00').getDay())] || []
  const ehHoje = data === hoje()
  const ini = Math.floor(Math.min(420, ...blocos.map((b) => b.inicio)) / 60) * 60
  const fim = Math.max(1260, ...blocos.map((b) => b.fim))
  const agora = minutosAgora()
  const b = blocos.find((x) => x.id === sel)

  function aplicarPadrao(p) {
    lote(doPadrao(p).map((x) => ({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { nome: x.nome, area: x.area ?? null, projetoId: x.projetoId || '', ...(x.pomodoro != null ? { pomodoro: x.pomodoro } : {}), inicio: x.inicio, fim: x.fim, data, tarefas: [], feito: false } })))
    toast('DRD “' + p.nome + '” aplicado neste dia')
  }
  function mover(ds, dd) {
    const novo = { ...b, inicio: b.inicio + ds, fim: b.fim + ds + dd }
    if (novo.fim - novo.inicio < 15) novo.fim = novo.inicio + 15
    if (novo.inicio < 0) { novo.fim -= novo.inicio; novo.inicio = 0 }
    const ops = [{ op: 'mudar', tipo: 'bloco', id: b.id, dados: { inicio: novo.inicio, fim: novo.fim } }]
    if (cascata && novo.fim > b.fim) {
      const ord = blocos.map((x) => (x.id === b.id ? novo : { ...x })).sort((x, y) => x.inicio - y.inicio)
      for (let j = ord.findIndex((x) => x.id === b.id) + 1; j < ord.length; j++) {
        const pr = ord[j - 1], cur = ord[j]
        if (cur.inicio < pr.fim) { const k = pr.fim - cur.inicio; cur.inicio += k; cur.fim += k; ops.push({ op: 'mudar', tipo: 'bloco', id: cur.id, dados: { inicio: cur.inicio, fim: cur.fim } }) }
      }
    }
    lote(ops)
  }
  function empurrar() {
    const ops = blocos.filter((x) => x.inicio >= agora).map((x) => ({ op: 'mudar', tipo: 'bloco', id: x.id, dados: { inicio: x.inicio + 15, fim: x.fim + 15 } }))
    if (!ops.length) { toast('Nenhum bloco depois de agora'); return }
    lote(ops); toast(ops.length + ' blocos empurrados 15 min')
  }
  function novoBloco() {
    let s = ehHoje ? Math.ceil(agora / 15) * 15 : 540
    for (const x of blocos) { if (x.fim <= s) continue; if (x.inicio - s >= 60) break; s = Math.max(s, x.fim) }
    const id = criar('bloco', { data, nome: 'Novo bloco', area: 'neutro', inicio: s, fim: s + 60, tarefas: [], feito: false })
    setSel(id); setEditar(id)
  }
  const passa = blocos.filter((x) => x.fim > 1260)

  return (
    <>
      <div className="blkbar">
        <div className="toolbar" style={{ margin: 0 }}>
          <button className="btn sm" onClick={novoBloco}><Ico n="plus" /> Bloco</button>
          <button className="btn sm" aria-pressed={cascata} onClick={() => setCascata(!cascata)} title="Ao mover um bloco, os seguintes se ajustam">Cascata {cascata ? 'ligada' : 'desligada'}</button>
          {ehHoje && blocos.length > 0 && <button className="btn sm" onClick={empurrar}>Atrasei: +15 min no resto do dia</button>}
          {passa.length > 0 && <span className="warn">{passa[passa.length - 1].nome} passa das 21:00</span>}
        </div>
        {b ? (
          <div className="toolbar" style={{ margin: '10px 0 0' }}>
            <span className="small" style={{ fontWeight: 600 }}>{b.nome} · <span className="num">{hhmm(b.inicio)}–{hhmm(b.fim)}</span></span>
            <button className="btn sm" onClick={() => mover(-15, 0)}>← 15 min antes</button>
            <button className="btn sm" onClick={() => mover(15, 0)}>15 min depois →</button>
            <button className="btn sm" onClick={() => mover(0, -15)}>Encurtar</button>
            <button className="btn sm" onClick={() => mover(0, 15)}>Alongar</button>
            <button className="btn sm" onClick={() => setEditar(b.id)}><Ico n="pen" /> Editar</button>
            <button className="btn sm" onClick={() => mudar('bloco', b.id, { feito: !b.feito })}>{b.feito ? 'Reabrir' : 'Concluir'}</button>
            <button className="btn sm danger" onClick={() => setConf(b.id)} aria-label="Excluir bloco"><Ico n="trash" /></button>
          </div>
        ) : blocos.length > 0 && <p className="small muted" style={{ margin: '8px 0 0' }}>Toque em um bloco para ajustar o horário.</p>}
      </div>
      {!blocos.length ? (
        <div className="vazio">
          Nenhum bloco planejado para este dia.
          <div className="row-actions" style={{ justifyContent: 'center' }}>
            {padroes.filter((p) => doPadrao(p).length).map((p) => <button key={p.id} className="btn sm pri" onClick={() => aplicarPadrao(p)}>Usar “{p.nome}”</button>)}
            <a className="btn sm" href="#padroes">Editar DRD</a>
            <button className="btn sm" onClick={novoBloco}><Ico n="plus" /> Bloco vazio</button>
          </div>
        </div>
      ) : (
        <div className="tl" style={{ height: (fim - ini) * PX + 20 }}>
          {Array.from({ length: Math.floor((fim - ini) / 60) + 1 }, (_, i) => ini + i * 60).map((m) => <div key={m} className="hr" style={{ top: (m - ini) * PX }}><span>{hhmm(m)}</span></div>)}
          {blocos.map((x) => {
            const tks = (x.tarefas || []).map((id) => doDia.find((t) => t.id === id)).filter(Boolean)
            const h = (x.fim - x.inicio) * PX - 3
            return (
              <button key={x.id} className={`blk a-${x.area || 'neutro'} ${x.area ? '' : 'respiro'} ${x.projetoId ? '' : 'sem-projeto'} ${sel === x.id ? 'sel' : ''} ${x.feito ? 'feito' : ''}`}
                style={{ top: (x.inicio - ini) * PX + 1, height: h, ...corBloco(x, um) }} onClick={() => setSel(sel === x.id ? null : x.id)} aria-label={`${x.nome}, ${hhmm(x.inicio)} a ${hhmm(x.fim)}`}>
                <span className="bn">{x.nome}</span><span className="bh">{hhmm(x.inicio)} – {hhmm(x.fim)} · {dur(x.fim - x.inicio)}</span>
                {h > 62 && tks.length > 0 && <ul>{tks.map((t) => <li key={t.id} className={feitaEm(t, data) ? 'f' : ''}>○ {t.titulo}</li>)}</ul>}
              </button>
            )
          })}
          {ehHoje && agora >= ini && agora <= fim && <div className="now" style={{ top: (agora - ini) * PX }}><span>agora {hhmm(agora)}</span></div>}
        </div>
      )}
      {editar && <EditarBloco b={lista('bloco').find((x) => x.id === editar)} onFechar={() => setEditar(null)} />}
      {conf && <Confirmar texto="Excluir este bloco?" onSim={() => { remover('bloco', conf); setSel(null); setConf(null) }} onNao={() => setConf(null)} />}
    </>
  )
}

const paraMin = (v) => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + m }

export function EditarBloco({ b: b0, onFechar, novo }) {
  const { lista, lote, remover, um, mudar } = useStore()
  // Bloco novo (só deste dia): o mesmo formulário, e ao salvar ele é criado.
  const b = b0 || (novo ? { id: novoId(), nome: 'Novo bloco', area: 'neutro', projetoId: '', data: novo.data, inicio: novo.inicio, fim: novo.fim, tarefas: [], pomodoro: false } : null)
  const [f, setF] = useState(() => b ? { nome: b.nome, area: b.area || '', projetoId: b.projetoId || '', inicio: hhmm(b.inicio), fim: hhmm(b.fim), tarefas: b.tarefas || [], pomodoro: usaPomodoro(b) } : null)
  const [conf, setConf] = useState(false)
  if (!b || !f) return null
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const tarefas = lista('tarefa')
  const doDia = tarefasDoDia(tarefas, b.data)
  const soltas = aPlanejar(tarefas).filter((t) => !doDia.some((x) => x.id === t.id))
  const escolhidas = f.tarefas.map((id) => tarefas.find((t) => t.id === id)).filter(Boolean)
  const cap = paraMin(f.fim) - paraMin(f.inicio)
  const ocup = somaEstimativa(escolhidas)
  const alterna = (id) => set('tarefas', f.tarefas.includes(id) ? f.tarefas.filter((x) => x !== id) : [...f.tarefas, id])
  function salvar() {
    const i = paraMin(f.inicio), e = Math.max(paraMin(f.fim), i + 15)
    const dados = { nome: f.nome.trim() || 'Bloco', area: f.area || null, projetoId: f.projetoId || '', inicio: i, fim: e, tarefas: f.tarefas, pomodoro: !!f.pomodoro }
    const ops = [novo ? { op: 'criar', tipo: 'bloco', id: b.id, dados: { ...dados, data: b.data, feito: false } } : { op: 'mudar', tipo: 'bloco', id: b.id, dados }]
    for (const id of f.tarefas) {
      const t = tarefas.find((x) => x.id === id)
      if (t && !t.recorrencia && t.data !== b.data) ops.push({ op: 'mudar', tipo: 'tarefa', id, dados: { data: b.data, semana: null, entrada: false } })
    }
    for (const o of lista('bloco')) {
      if (o.id !== b.id && (o.tarefas || []).some((id) => f.tarefas.includes(id))) ops.push({ op: 'mudar', tipo: 'bloco', id: o.id, dados: { tarefas: o.tarefas.filter((id) => !f.tarefas.includes(id)) } })
    }
    lote(ops)
    onFechar()
  }
  const item = (t) => (
    <label key={t.id} className="chk-sm" style={{ padding: '5px 0' }}>
      <input type="checkbox" checked={f.tarefas.includes(t.id)} onChange={() => alterna(t.id)} />
      <span style={{ flex: 1 }}>{t.titulo}</span>{t.estimativa > 0 && <span className="small muted">{fmtMin(t.estimativa)}</span>}
    </label>
  )
  if (conf) return <Confirmar texto={`Tirar “${b.nome}” só deste dia (${curto(b.data)})? O DRD continua igual, e as tarefas deste bloco ficam no dia, sem horário.`} sim="Tirar deste dia" onSim={() => { remover('bloco', b.id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo={(novo ? 'Novo bloco · ' : 'Bloco · ') + curto(b.data)} onFechar={onFechar}>
      <div className="field"><label htmlFor="eb-n">Nome</label><input type="text" id="eb-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} /></div>
      <div className="field"><label htmlFor="eb-o">Projeto ou área</label>
        <OpcoesBloco id="eb-o" valor={valorBloco(f)} onChange={(v) => setF((x) => ({ ...x, ...lerValorBloco(v, um, x.nome) }))} />
        <span className="sub">Ligado a um projeto, o bloco fica com a cor do projeto.</span></div>
      <div className="field"><label>Horário</label><div className="inline"><input type="time" value={f.inicio} onChange={(e) => set('inicio', e.target.value)} aria-label="Início" style={{ width: 130 }} /> até <input type="time" value={f.fim} onChange={(e) => set('fim', e.target.value)} aria-label="Fim" style={{ width: 130 }} /></div></div>
      <label className="chk-sm" style={{ marginBottom: 14 }}><input type="checkbox" checked={!!f.pomodoro} onChange={(e) => set('pomodoro', e.target.checked)} />
        Dividir em pomodoros {RITMO.trab}/{RITMO.pausa}{f.pomodoro ? ` · ${pomodorosDoBloco({ inicio: paraMin(f.inicio), fim: paraMin(f.fim), pomodoro: true }).length} cabem` : ''}</label>
      <div className="field">
        <label>Tarefas deste bloco <span className="small muted" style={{ fontWeight: 400 }}>· {fmtMin(ocup) || '0 min'} de {fmtMin(cap)}</span></label>
        <div className={`bar a-${ocup > cap ? 'saude' : 'fin'}`}><i style={{ width: Math.min(100, cap ? (ocup / cap) * 100 : 0) + '%' }} /></div>
        {ocup > cap && <span className="warn">Passa do tempo do bloco em {fmtMin(ocup - cap)}.</span>}
        {doDia.length > 0 && <><span className="sub" style={{ marginTop: 6 }}>Tarefas deste dia</span>{doDia.map(item)}</>}
        {soltas.length > 0 && <><span className="sub" style={{ marginTop: 10 }}>Tarefas sem dia (entram neste dia ao marcar)</span>{soltas.map(item)}</>}
        {!doDia.length && !soltas.length && <span className="small muted">Nenhuma tarefa para escolher. Crie tarefas com “Planejar depois”.</span>}
      </div>
      {novo ? <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={salvar}>Criar bloco</button></div> : <>
      <div className="navrow"><button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Tirar deste dia</button><button className="btn pri" onClick={salvar}>Salvar</button></div>
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }} onClick={() => { mudar('bloco', b.id, { pulado: !b.pulado }); onFechar() }}>{b.pulado ? 'Desfazer “não fiz hoje”' : 'Não fiz hoje (fica registrado, recolhido)'}</button></>}
    </Sheet>
  )
}

/** Pontinhos dos pomodoros do dia; ao tocar, mostra a legenda (cor = projeto do bloco). */
function Ciclos({ slots }) {
  const { um } = useStore()
  const [ver, setVer] = useState(false)
  const grupos = []
  for (const s of slots) {
    const p = s.b.projetoId ? um('projeto', s.b.projetoId) : null
    const k = p ? p.id : 'b:' + s.b.nome
    let g = grupos.find((x) => x.k === k)
    if (!g) { g = { k, nome: p ? p.nome.split(/[:—]/)[0].trim() : s.b.nome, b: s.b, total: 0, feitos: 0 }; grupos.push(g) }
    g.total++; if (s.feito) g.feitos++
  }
  return (
    <>
      <button className="md-ciclos" onClick={() => setVer(!ver)} aria-expanded={ver} aria-label={`${slots.filter((s) => s.feito).length} de ${slots.length} pomodoros feitos. Toque para ver a legenda.`}>
        <span className="small muted">ciclos</span>{slots.map((s) => <i key={s.b.id + s.slot.i} className={s.feito ? 'on' : ''} style={corBloco(s.b, um)} />)}
      </button>
      {ver && (
        <ul className="md-legenda">
          {grupos.map((g) => <li key={g.k} style={corBloco(g.b, um)}><i /><span className="n">{g.nome}</span><span className="num small muted">{g.feitos} de {g.total}</span></li>)}
          <li className="small muted" style={{ display: 'block' }}>Cada pontinho é um pomodoro de 30 + 10 min; fica cheio quando é feito.</li>
        </ul>
      )}
    </>
  )
}

/** As 3 metas do ciclo atual, cada uma com a sua foto (no lugar da foto única do “Bom dia”). */
export function MetasCiclo({ ciclo }) {
  const { mudar } = useStore()
  const [ed, setEd] = useState(null)
  const metas = ciclo.metas || []
  const salvar = (lst) => mudar('ciclo', ciclo.id, { metas: lst })
  return (
    <>
      <div className="metas3">
        {[0, 1, 2].map((i) => { const m = metas[i]; return m ? (
          <button key={i} className="m3" onClick={() => setEd({ ...m, i })} aria-label={'Meta do ciclo: ' + m.nome}>
            {m.foto ? <Img src={m.foto} /> : <span className="m3-vazio" />}
            <span className="m3-n">{(m.nome || '').replace(/-/g, '\u2011')}</span>
          </button>
        ) : (
          <button key={i} className="m3 add" onClick={() => setEd({ nome: '', area: 'vida', progresso: 0, foto: '', i: -1 })} aria-label="Escrever uma meta do ciclo"><Ico n="plus" /><span className="small">meta {i + 1}</span></button>
        ) })}
      </div>
      {ed && (
        <Sheet titulo={ed.i < 0 ? 'Meta do ciclo' : 'Meta do ciclo'} onFechar={() => setEd(null)}>
          <div className="field"><label htmlFor="m3-n">Meta</label><input type="text" id="m3-n" value={ed.nome} onChange={(e) => setEd({ ...ed, nome: e.target.value })} placeholder="Ex.: Lançar o e-book" autoFocus /></div>
          <div className="field"><label>Foto que representa</label><div className="inline">{ed.foto && <Img src={ed.foto} style={{ width: 72, height: 72, borderRadius: 14, objectFit: 'cover' }} />}
            <FotoBotao onFoto={(u) => setEd({ ...ed, foto: u })} rotulo={ed.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
          <div className="navrow">
            {ed.i >= 0 ? <button className="btn danger" onClick={() => { salvar(metas.filter((_, j) => j !== ed.i)); setEd(null) }}><Ico n="trash" /> Remover</button> : <span />}
            <button className="btn pri" onClick={() => { if (!ed.nome.trim()) return; const { i, ...m } = ed; m.nome = m.nome.trim(); salvar(i < 0 ? [...metas, m] : metas.map((x, j) => (j === i ? m : x))); setEd(null) }}>Salvar</button>
          </div>
        </Sheet>
      )}
    </>
  )
}

/** Nome curto do dia escolhido: hoje, amanhã, ontem ou “qua, 2 dez”. */
function rotuloDia(d) {
  if (d === hoje()) return 'hoje'
  if (d === addD(hoje(), 1)) return 'amanhã'
  if (d === addD(hoje(), -1)) return 'ontem'
  const x = new Date(d + 'T12:00')
  return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][x.getDay()] + ', ' + curto(d)
}
