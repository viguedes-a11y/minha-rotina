// Modo foco: timer em anel (foco de 30 min, depois tarefa de casa, pausa ou mais um foco) e o ▶ das tarefas.
import { useState } from 'react'
import { useStore } from './store'
import { acoes, tempoFoco, duracao, guardarModo, hms, mmss, modoPreferido, pausaPreferida, testarAlarme, useTimer } from './timer'
import { estadoAvisos, ligarAvisos, testarAvisos } from './avisos'
import { RITMO, fmtMin, hhmm, hoje, idsDoProjeto, porOrdem, tarefasDoDia } from './util'
import { Ico, Img, OpcoesProjeto, Seg, Sheet, nomeCurto } from './ui'
import { SUGESTOES, usePausasDoDia } from './pages/Pausas'

/** Escolher uma tarefa aberta de qualquer dia: pelos projetos (entra no projeto e escolhe), ou buscando pelo nome. */
export function BuscarTarefa({ onEscolher, onFechar }) {
  const { lista, um } = useStore()
  const [q, setQ] = useState('')
  const [pid, setPid] = useState(null) // null = lista de projetos; '' = sem projeto
  const norm = (x) => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, '')
  const termos = norm(q).split(/\s+/).filter(Boolean)
  const projetos = lista('projeto').filter((p) => p.estado !== 'concluido')
  const projNome = (t) => { const p = t.projetoId ? um('projeto', t.projetoId) : null; return p ? nomeCurto(p) : '' }
  const abertas = lista('tarefa').filter((t) => !t.feita && !t.recorrencia)
  const ordem = (a, b) => (a.data === hoje() ? -1 : 0) - (b.data === hoje() ? -1 : 0) || (a.prio || 9) - (b.prio || 9) || (a.titulo || '').localeCompare(b.titulo || '')
  const quando = (t) => (t.data ? (t.data === hoje() ? 'hoje' : t.data.slice(8, 10) + '/' + t.data.slice(5, 7)) : 'sem data')
  const conta = (id) => { const ids = idsDoProjeto(projetos, id); return abertas.filter((t) => ids.has(t.projetoId)).length }
  const filhos = (id) => projetos.filter((p) => (p.paiId || '') === id).sort(porOrdem)
  const linhaTarefa = (t, comProj) => (
    <button key={t.id} type="button" className="pm-opt" onClick={() => onEscolher(t)}>
      <span>{t.prio ? 'P' + t.prio + ' · ' : ''}{t.titulo}<span className="small muted pm-opt-x">{[comProj ? projNome(t) : '', quando(t)].filter(Boolean).join(' · ')}</span></span>
      {t.estimativa > 0 && <span className="small muted">{fmtMin(t.estimativa)}</span>}
    </button>)
  const linhaProjeto = (p) => (
    <button key={p.id} type="button" className="pm-opt bt-proj" onClick={() => setPid(p.id)}>
      <span className="bt-p">{p.foto ? <Img src={p.foto} /> : <i style={{ background: 'var(--' + (p.area || 'neutro') + ', var(--line))' }} />}<b>{p.nome}</b></span>
      <span className="small muted">{conta(p.id)} ›</span>
    </button>)
  let corpo
  if (termos.length) {
    const achadas = abertas.filter((t) => termos.every((w) => norm(t.titulo + ' ' + projNome(t)).includes(w))).sort(ordem).slice(0, 40)
    corpo = achadas.length ? achadas.map((t) => linhaTarefa(t, true)) : <p className="small muted">Nenhuma tarefa aberta com “{q}”.</p>
  } else if (pid === null) {
    const semProj = abertas.filter((t) => !t.projetoId).length
    corpo = <>{filhos('').filter((p) => conta(p.id) > 0).map(linhaProjeto)}
      {semProj > 0 && <button type="button" className="pm-opt bt-proj" onClick={() => setPid('')}><span className="bt-p"><i /><b>Sem projeto</b></span><span className="small muted">{semProj} ›</span></button>}</>
  } else {
    const p = pid ? um('projeto', pid) : null
    const subs = pid ? filhos(pid).filter((x) => conta(x.id) > 0) : []
    const ts = abertas.filter((t) => (t.projetoId || '') === pid).sort(ordem)
    corpo = <>
      <button type="button" className="tlink small bt-voltar" onClick={() => setPid(p && p.paiId ? p.paiId : null)}>‹ {p && p.paiId ? nomeCurto(um('projeto', p.paiId)) : 'Projetos'}</button>
      <b className="bt-tit">{p ? p.nome : 'Sem projeto'}</b>
      {subs.length > 0 && <><span className="sub">Subprojetos</span>{subs.map(linhaProjeto)}</>}
      {ts.length > 0 && <>{subs.length > 0 && <span className="sub">Tarefas</span>}{ts.map((t) => linhaTarefa(t, false))}</>}
      {!subs.length && !ts.length && <p className="small muted">Nenhuma tarefa aberta aqui.</p>}
    </>
  }
  return (
    <Sheet titulo="Escolher tarefa" onFechar={onFechar}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Ou buscar pelo nome" aria-label="Buscar tarefa" style={{ width: '100%' }} />
      <div className="pm-opts" style={{ marginTop: 10 }}>{corpo}</div>
    </Sheet>
  )
}

/** Botão ▶ das tarefas: começa o foco nela. */
export function BotaoFocar({ t, pomo }) {
  const { toast } = useStore()
  const tm = useTimer('')
  const ativa = tm.rodando && tm.tarefaId === t.id
  if (t.recorrencia || t.feita) return null
  const subir = () => window.scrollTo({ top: 0, behavior: 'smooth' })
  // ▶ timer com o tempo da tarefa (até 30 min); reloginho = cronômetro (conta até você parar).
  const timer = () => { if (ativa) return; acoes.focar(t, tempoFoco(t), pausaPreferida(), pomo || null); toast(`Foco de ${tempoFoco(t)} min em “${t.titulo}”`); subir() }
  const crono = () => { if (ativa) return; acoes.cronometro(t); toast('Cronômetro em “' + t.titulo + '”'); subir() }
  if (ativa) return <button className="iconbtn on" title="Em foco agora" aria-label="Em foco agora"><Ico n={tm.modo === 'cronometro' ? 'relogio' : 'play'} /></button>
  return (
    <span className="focar-2">
      <button className="iconbtn" onClick={timer} title={`Timer de ${tempoFoco(t)} min`} aria-label={`Timer de ${tempoFoco(t)} min: ${t.titulo}`}><Ico n="play" /></button>
      <button className="iconbtn" onClick={crono} title="Cronômetro" aria-label={'Cronômetro: ' + t.titulo}><Ico n="relogio" /></button>
    </span>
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
  const [avisos, setAvisos] = useState(estadoAvisos)
  async function ativarAvisos() {
    try {
      const r = await ligarAvisos()
      setAvisos(r)
      if (r === 'ligados') { const n = await testarAvisos(); toast(n ? 'Avisos ligados ✓ (mandei um teste)' : 'Avisos ligados ✓') }
      else if (r === 'instalar') toast('No iPhone: Compartilhar › “Adicionar à Tela de Início” e abra o Foco por lá')
      else if (r === 'bloqueados') toast('As notificações estão bloqueadas nos Ajustes do celular')
      else toast('Este navegador não aceita avisos')
    } catch (e) { toast(e.message || 'Não consegui ligar os avisos') }
  }
  const setModo = (m) => { setModoSt(m); guardarModo(m) }
  const tarefa = t.tarefaId ? lista('tarefa').find((x) => x.id === t.tarefaId) : null
  const emCasa = t.rodando && t.fase === 'casa'
  const emDesc = t.rodando && t.fase === 'descanso'
  const fim = !t.rodando && t.terminou
  const crono = t.rodando ? t.modo === 'cronometro' : modo === 'cronometro'
  const casaHoje = P.sel.filter((x) => !P.feitas.includes(x.id))
  // Tarefa de 10 min: as escolhidas para hoje primeiro, depois o resto da lista.
  const cfg10 = lista('config').find((x) => x.id === 'ideias10')
  const nomes10 = new Set(P.itens.map((x) => (x.nome || '').toLowerCase()))
  const ideias10 = ((cfg10 && Array.isArray(cfg10.lista)) ? cfg10.lista : SUGESTOES).filter((n) => !nomes10.has(n.toLowerCase())).map((n) => ({ id: 'i:' + n, nome: n, ideia: true }))
  // Mesma ordem da “Minha lista” (Tarefas de 10 min); as escolhidas para hoje vêm primeiro.
  const ordem10 = (cfg10 && cfg10.ordem) || []
  const pos10 = (x) => { const a = ordem10.indexOf(x.ideia ? x.id : 'p:' + x.id), b = ordem10.indexOf('i:' + x.nome); const v = [a, b].filter((n) => n >= 0); return v.length ? Math.min(...v) : 1e6 }
  const resto10 = [...P.itens.filter((x) => !casaHoje.some((y) => y.id === x.id) && !P.feitas.includes(x.id)), ...ideias10].map((x, i) => ({ x, i })).sort((a, b) => pos10(a.x) - pos10(b.x) || a.i - b.i).map(({ x }) => x)
  // Sem repetir nomes (a mesma tarefa pode ter sido anotada duas vezes).
  const vistos10 = new Set()
  const opcoesCasa = [...casaHoje, ...resto10].filter((x) => { const k = (x.nome || '').trim().toLowerCase(); if (vistos10.has(k)) return false; vistos10.add(k); return true })
  const [novaCasa, setNovaCasa] = useState(null)
  const [escCasa, setEscCasa] = useState(null)
  const selCasa = escCasa ?? (opcoesCasa[0] ? opcoesCasa[0].id : '')
  // Começar direto por uma tarefa de casa (10/15) ou por um descanso (5–20), sem foco antes.
  const [minCasa, setMinCasa] = useState(pausaPreferida)
  const [minDesc, setMinDesc] = useState(10)
  const iniCasa = !t.rodando && !t.terminou && modo === 'casa'
  const iniDesc = !t.rodando && !t.terminou && modo === 'descanso'
  const R = 74, C = 2 * Math.PI * R
  const sugerida = agora && agora.tarefa && !agora.tarefa.feita ? agora.tarefa.id : ''
  const sel = escolha || sugerida || (candidatas[0] ? candidatas[0].id : '')
  const achar = (id) => lista('tarefa').find((x) => x.id === id) || null
  // Tarefas escolhidas pela busca (de outro dia ou projeto) entram na lista.
  const [buscadas, setBuscadas] = useState([])
  const [busca, setBusca] = useState(null)
  const extras = buscadas.map(achar).filter((x) => x && !x.feita && !candidatas.some((c) => c.id === x.id) && !(agora && agora.tarefa && agora.tarefa.id === x.id))
  const opcoes = [...extras, ...(agora && agora.tarefa && !candidatas.some((x) => x.id === agora.tarefa.id) ? [agora.tarefa] : []), ...candidatas]
  // Tarefa nova anotada direto no timer (o tempo já conta nela).
  const [nova, setNova] = useState(false)
  const minFoco = tempoFoco(nova ? null : lista('tarefa').find((x) => x.id === sel))
  const total = t.rodando ? duracao(t) : (iniCasa ? minCasa : iniDesc ? minDesc : minFoco) * 60000
  const resta = t.rodando ? t.resta : total
  const frac = crono ? (t.rodando ? (t.corrido % 3600000) / 3600000 : 0) : t.rodando ? 1 - resta / total : 0
  const [novoTitulo, setNovoTitulo] = useState('')
  const [novoProj, setNovoProj] = useState('')
  // Campo da tarefa: o texto aparece pequeno, no estilo do app; o seletor do celular fica por cima, invisível
  // (com 16 px, para o iPhone não dar zoom).
  const nomeSel = (valor) => { if (nova) return '+ Anotar uma tarefa nova'; const x = opcoes.find((o) => o.id === valor); return x ? (x.prioridade ? '★ ' : '') + x.titulo : 'Sem tarefa específica' }
  const seletor = (valor, onChange) => (
    <label className="sel-tarefa"><span className="sel-txt">{nomeSel(valor)}</span><span className="sel-seta" aria-hidden="true">⌄</span>
    <select value={nova ? '__nova' : valor} onChange={(e) => { const v = e.target.value; if (v === '__busca') setBusca(() => onChange); else if (v === '__nova') setNova(true); else { setNova(false); onChange(v) } }} aria-label="Tarefa em foco">
      {opcoes.map((x) => <option key={x.id} value={x.id}>{x.prioridade ? '★ ' : ''}{x.titulo}{x.estimativa ? ` · ${fmtMin(x.estimativa)}` : ''}</option>)}
      <option value="__busca">📁 Escolher de um projeto…</option>
      <option value="__nova">+ Anotar uma tarefa nova</option>
      <option value="">Sem tarefa específica</option>
    </select></label>
  )
  const folhaBusca = busca && <BuscarTarefa onFechar={() => setBusca(null)} onEscolher={(x) => { setBuscadas((l) => [x.id, ...l.filter((i) => i !== x.id)]); setNova(false); busca(x.id); setBusca(null) }} />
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
    return { id, titulo, projetoId: novoProj || "" }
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
    // Só conta para um pomodoro do DRD se ele for AGORA e for desta tarefa (ou estiver vazio).
    // Outra tarefa no horário de um pomodoro planejado não apaga o plano: fica como “⏱ fez …”.
    let pomo = null
    if (agora && agora.b && !agora.pausaAgora && !agora.proximo && !agora.feito) {
      const pm = agora.b.pomos || {}
      const plan = (pm[agora.slot.i] || {}).tarefaId
      if (!plan || (tk && plan === tk.id)) {
        pomo = { blocoId: agora.b.id, i: agora.slot.i, data: agora.b.data, ini: agora.slot.inicio, fim: agora.slot.fim }
        if (tk && !plan) mudar('bloco', agora.b.id, { pomos: { ...pm, [agora.slot.i]: { ...(pm[agora.slot.i] || {}), tarefaId: tk.id, ...(tk.projetoId && tk.projetoId !== agora.b.projetoId ? { projetoId: tk.projetoId } : {}) } } })
      }
    }
    acoes.focar(tk, tempoFoco(tk), pausaPreferida(), pomo)
  }
  // Ao fim de um período: tarefa do próximo foco (a do próximo pomodoro, ou a mesma de antes).
  const [escolhaFim, setEscolhaFim] = useState(null)
  const selFim = escolhaFim ?? ((t.proxPomo && t.proxPomo.tarefa && t.proxPomo.tarefa.id) || (t.tarefaId && opcoes.some((x) => x.id === t.tarefaId) ? t.tarefaId : sel))
  const pomoAtual = t.rodando && t.pomo && agora && agora.b && t.pomo.blocoId === agora.b.id ? agora : null
  return (
    <div className={'card anel-card ' + (emCasa ? 'casa' : emDesc ? 'descanso' : fim ? 'fim' : '')}>
      {folhaBusca}
      {!fim && <div className={'anel-topo' + (!t.rodando ? ' lado' : '')}><div className="anel" aria-live="polite">
        <svg viewBox="0 0 170 170" aria-hidden="true">
          <circle cx="85" cy="85" r={R} className="anel-fundo" />
          <circle cx="85" cy="85" r={R} className="anel-prog" strokeDasharray={C} strokeDashoffset={fim ? 0 : C * (1 - frac)} transform="rotate(-90 85 85)" />
        </svg>
        <div className="anel-txt">
          <span className="num anel-t">{crono ? hms(t.rodando ? t.corrido : 0) : fim ? '00:00' : mmss(resta)}</span>
          {!!t.pausadoEm && <span className="small muted">pausado</span>}
        </div>
      </div>
      {!t.rodando && <div className="modos modos-lado">{[['pomodoro', `Foco ${RITMO.trab} min`], ['casa', 'Tarefa de casa'], ['descanso', 'Descanso'], ['cronometro', 'Cronômetro']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={modo === k} onClick={() => setModo(k)}>{l}</button>)}</div>}
      </div>}
      {fim ? (
        <div className="fim-periodo fim-compacto" aria-live="polite">
          <div className="fim-cab"><b className="fim-t">{t.terminou === 'trabalho' ? `✓ ${t.trab} min de foco` : t.terminou === 'casa' ? '✓ Tarefa de casa feita' : '✓ Pausa feita'}</b><span className="small muted">o que vem agora?</span></div>
          <div className="fim-linha"><span className="fim-r">10 min</span>
            <div className="fim-ch">{[10, 15].map((m) => <button key={m} type="button" className="chip" onClick={() => acoes.seguir('casa', m)} aria-label={`Tarefa de ${m} min`}>{m}′</button>)}</div></div>
          <div className="fim-linha"><span className="fim-r">Pausa</span>
            <div className="fim-ch">{[5, 10, 15, 20].map((m) => <button key={m} type="button" className="chip" onClick={() => acoes.seguir('descanso', m)} aria-label={`Pausa de ${m} min`}>{m}′</button>)}</div></div>
          <div className="fim-linha fim-foco"><span className="fim-r">Foco</span>
            <div className="fim-sel">{seletor(selFim, setEscolhaFim)}</div>
            <button className="btn pri sm" onClick={() => { let tk = achar(selFim); if (nova) { tk = criarNova(); if (!tk) return } acoes.seguir('trabalho', undefined, tk) }} aria-label="Começar mais um foco de 30 min"><Ico n="play" s={13} /> 30′</button></div>
          {camposNova}
          <button className="tlink small fim-enc" onClick={acoes.parar}>Encerrar por agora</button>
        </div>
      ) : !t.rodando ? (
        <>
          {iniCasa ? (
            <>
              <div className="chips" style={{ justifyContent: 'center' }}>{[10, 15].map((m) => <button key={m} type="button" className="chip" aria-pressed={minCasa === m} onClick={() => setMinCasa(m)}>{m} min</button>)}</div>
              <label className="sel-tarefa"><span className="sel-txt">{novaCasa != null ? '+ Anotar uma tarefa nova' : (opcoesCasa.find((x) => x.id === selCasa) || {}).nome || 'Sem tarefa específica'}</span><span className="sel-seta" aria-hidden="true">⌄</span>
                <select value={novaCasa != null ? '__nova' : selCasa} onChange={(e) => { if (e.target.value === '__nova') setNovaCasa(''); else { setNovaCasa(null); setEscCasa(e.target.value) } }} aria-label="Tarefa de 10 min">
                  <option value="__nova">+ Anotar uma tarefa nova</option>
                  {opcoesCasa.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                  <option value="">Sem tarefa específica</option>
                </select></label>
              {novaCasa != null && <input type="text" autoFocus value={novaCasa} onChange={(e) => setNovaCasa(e.target.value)} placeholder="Ex.: limpar o espelho" aria-label="Nova tarefa de 10 min" style={{ width: '100%' }} />}
              <button className="btn pri" style={{ justifyContent: 'center', width: '100%' }} onClick={() => { let x = novaCasa != null ? null : opcoesCasa.find((y) => y.id === selCasa) || null
                if (novaCasa != null) {
                  const n = novaCasa.trim()
                  if (!n) { toast('Escreva a tarefa de 10 min.'); return }
                  const ex = P.itens.find((y) => (y.nome || '').trim().toLowerCase() === n.toLowerCase())
                  x = ex || { id: criar('pausa', { nome: n, ativo: true, ordem: lista('pausa').length }), nome: n }
                  setNovaCasa(null); setEscCasa(x.id)
                }
                if (x && x.ideia) { const id = criar('pausa', { nome: x.nome, ativo: true, ordem: lista('pausa').length }); x = { id, nome: x.nome } }
                if (x) P.escolher(x.id); acoes.seguir('casa', minCasa, x) }}><Ico n="play" /> Começar tarefa de {minCasa} min</button>
            </>
          ) : iniDesc ? (
            <>
              <div className="chips" style={{ justifyContent: 'center' }}>{[5, 10, 15, 20].map((m) => <button key={m} type="button" className="chip" aria-pressed={minDesc === m} onClick={() => setMinDesc(m)}>{m} min</button>)}</div>
              <button className="btn pri" style={{ justifyContent: 'center', width: '100%' }} onClick={() => acoes.seguir('descanso', minDesc)}><Ico n="play" /> Começar descanso de {minDesc} min</button>
            </>
          ) : <>
          {seletor(sel, setEscolha)}
          {camposNova}
          <button className="btn pri" style={{ justifyContent: 'center', width: '100%' }} onClick={crono ? () => { let tk = achar(sel); if (nova) { tk = criarNova(); if (!tk) return } acoes.cronometro(tk) } : comecar}>
            <Ico n="play" /> {crono ? 'Começar cronômetro' : `Começar foco de ${minFoco} min`}</button>
          </>}
        </>
      ) : (
        <>
          {!emCasa && !emDesc && (trocando || !t.tarefaId
            ? <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>{seletor(t.tarefaId, (id) => { acoes.trocarTarefa(achar(id)); setTrocando(false) })}{camposNova}
              {nova && <button className="btn sm pri" onClick={() => { const tk = criarNova(); if (tk) { acoes.trocarTarefa(tk); setTrocando(false) } }}>Usar esta tarefa</button>}</div>
            : <div className="anel-tarefa"><span className="small muted">{pomoAtual ? `pomodoro ${pomoAtual.slot.i + 1} · ${pomoAtual.b.nome}` : 'agora'}</span><b>{t.tarefaTitulo}</b>
              {tarefa && (tarefa.tempoGasto || tarefa.estimativa) ? <span className="small muted">⏱ {fmtMin(tarefa.tempoGasto || 0) || '0 min'}{tarefa.estimativa ? ` de ${fmtMin(tarefa.estimativa)}` : ''}</span> : null}</div>)}
          {emCasa && t.casaId && P.itens.some((x) => x.id === t.casaId) ? (
            <div className="anel-tarefa"><b>{t.casaNome}</b>
              {P.feitas.includes(t.casaId) ? <span className="small muted">feita ✓</span> : <button className="btn sm" onClick={() => { P.alternar(t.casaId); toast('“' + t.casaNome + '” feita') }}><Ico n="check" s={12} /> Feita</button>}</div>
          ) : emCasa && (casaHoje.length ? (
            <div className="casa-lista">{casaHoje.slice(0, 4).map((x) => <button key={x.id} className="chip" onClick={() => { P.alternar(x.id); toast('“' + x.nome + '” feita') }}><Ico n="check" s={12} /> {x.nome}</button>)}</div>
          ) : <div className="anel-tarefa"><b>Uma tarefa rápida da casa</b><a className="small" href="#pausas">escolher tarefas de 10 min</a></div>)}
          {emDesc && <div className="anel-tarefa"><b>Descanse 🌿</b><span className="small muted">Água, alongar, respirar.</span></div>}
          <div className="row-actions" style={{ justifyContent: 'center' }}>
            {t.pausadoEm ? <button className="btn sm pri" onClick={acoes.continuar}><Ico n="play" /> Continuar</button> : <button className="btn sm" onClick={acoes.pausar}>Pausar</button>}
            {!crono && <button className="btn sm" onClick={acoes.pular}>{emCasa || emDesc ? 'Terminei' : 'Encerrar foco'}</button>}
            {!emCasa && !emDesc && tarefa && <button className="btn sm" onClick={concluir}><Ico n="check" s={13} /> Concluir</button>}
            {!emCasa && !emDesc && !trocando && t.tarefaId && <button className="btn sm" onClick={() => setTrocando(true)}>Trocar</button>}
            <button className="btn sm danger" onClick={() => { const min = Math.round(t.corrido / 60000); acoes.parar(); if (crono && t.tarefaId) toast(`${min ? fmtMin(min) : 'Menos de 1 min'} em “${t.tarefaTitulo}”`) }}>{crono ? 'Parar e salvar' : 'Parar'}</button>
          </div>
        </>
      )}
      {!crono && avisos !== 'ligados' && avisos !== 'sem-suporte' && (
        <button className="tlink small aviso-link" onClick={ativarAvisos}>🔔 {avisos === 'instalar' ? 'Para avisar com a tela bloqueada, instale o Foco na tela de início' : avisos === 'bloqueados' ? 'Notificações bloqueadas nos Ajustes do celular' : 'Ativar aviso com a tela bloqueada'}</button>
      )}
    </div>
  )
}
