import { useState } from 'react'
import { DiaCompromissos, EditarCompromisso, LinhaCompromisso, horaDe, periodo, useCompromissos } from '../compromissos'
import { useStore } from '../store'
import { ColocarNoDia, Confirmar, EditarTarefa, FotoBotao, Head, Ico, Img, NovaTarefa, Seg, Sheet, Tag, TaskRow, useTarefa, corBloco } from '../ui'
import { EditarBloco } from './Hoje'
import { tarefaNoProjeto, DSEM, DSEM3, MESES, aPlanejar, addD, cicloAtual, curto, dt, execucao, feitaEm, fmtMin, hhmm, hoje, iso, novoId, porOrdem, rotuloSemana, segunda, somaEstimativa, tarefasDaSemana, tarefasDoDia } from '../util'

export default function Semana({ onMapa }) {
  const { lista, um, mudar, criar } = useStore()
  const [seg, setSeg] = useState(segunda(hoje()))
  const [modo, setModo] = useState('semana')
  const [mes, setMes] = useState(() => { const d = new Date(); return [d.getFullYear(), d.getMonth()] })
  const [editando, setEditando] = useState(null)
  const [nova, setNova] = useState(null)
  const [colocar, setColocar] = useState(null)
  const [locar, setLocar] = useState(null)
  const { alternar } = useTarefa()
  const tarefas = lista('tarefa')
  const e = execucao(tarefas, seg)
  const fimSem = addD(seg, 6)
  // Tema da semana: uma foto por semana (sem foto, usa a da semana anterior mais próxima).
  const cfgTema = um('config', 'temas-semana')
  const temas = (cfgTema && cfgTema.fotos) || {}
  const fotoSemana = temas[seg] || (Object.keys(temas).filter((k) => k < seg).sort().map((k) => temas[k]).pop()) || ''
  const salvarTema = (dados) => (cfgTema ? mudar('config', 'temas-semana', dados(cfgTema)) : criar('config', { id: 'temas-semana', fotos: {}, metas: {}, ...dados({ fotos: {}, metas: {} }) }))
  const salvarFotoSemana = (u) => salvarTema((c) => ({ fotos: { ...(c.fotos || {}), [seg]: u } }))
  // As 3 metas da semana: o que quero realizar nesta semana.
  const metasSem = ((cfgTema && cfgTema.metas) || {})[seg] || []
  const salvarMetas = (l) => salvarTema((c) => ({ metas: { ...(c.metas || {}), [seg]: l } }))
  const [editarSemana, setEditarSemana] = useState(false)
  const c = cicloAtual(lista('ciclo'), seg)
  const titulo = `${dt(seg).getDate()}${dt(seg).getMonth() !== dt(fimSem).getMonth() ? ' de ' + MESES[dt(seg).getMonth()] : ''} a ${dt(fimSem).getDate()} de ${MESES[dt(fimSem).getMonth()]}`
  const semDia = tarefas.filter((t) => !t.entrada && !t.recorrencia && !t.data && t.semana === seg)
  const daSemana = tarefasDaSemana(tarefas, seg)
  const projetos = lista('projeto').filter((p) => p.estado === 'ativo').sort(porOrdem)

  const emBloco = (b, id) => (b.tarefas || []).includes(id) || Object.values(b.pomos || {}).some((v) => [v.tarefaId, ...(v.outras || [])].includes(id))
  const blocosDe = (t, d) => lista('bloco').filter((b) => b.data === d && emBloco(b, t.id)).sort((x, y) => x.inicio - y.inicio)
  const mini = (t, data) => {
    const p = t.projetoId ? um('projeto', t.projetoId) : null
    const a = (p && p.area) || t.area || 'neutro'
    return (
      <div key={t.id + data} className={`mini a-${a} ${feitaEm(t, data) ? 'done' : ''}`}>
        <button className="chk" onClick={() => alternar(t, data)} aria-label={'Concluir: ' + t.titulo}><Ico n="check" /></button>
        <button className="tlink mini-t" style={{ fontSize: 13 }} onClick={() => setLocar({ t, d: data })}>{t.recorrencia ? '↻ ' : ''}{t.titulo}
          {blocosDe(t, data).length > 0 && <span className="mini-b">{blocosDe(t, data).map((b) => hhmm(b.inicio) + ' ' + b.nome).join(' · ')}</span>}</button>
      </div>
    )
  }

  return (
    <>
      <Head eyebrow={c.ciclo ? `${c.ciclo.nome} · ${rotuloSemana(c)}` : 'Semana'} titulo={titulo} q="O que preciso executar" onMapa={onMapa}
        foto={{ chave: 'semana', src: fotoSemana, onLapis: () => setEditarSemana(true) }} />
      <MetasSemana metas={metasSem} onMudar={salvarMetas} onEditar={() => setEditarSemana(true)} />
      {editarSemana && <EditarSemana titulo={titulo} foto={fotoSemana} metas={metasSem} onFoto={salvarFotoSemana} onMetas={salvarMetas} onFechar={() => setEditarSemana(false)} />}
      <div className="card exec">
        <div className="big num">{e.pct}%</div>
        <div><b style={{ fontWeight: 600 }}>Índice de execução</b> <span className="small muted num">· {e.f} de {e.n} tarefas</span></div>
        <div className="bar" style={{ '--c': 'var(--fin)' }}><i style={{ width: e.pct + '%' }} /><span className="goal" style={{ left: '85%' }} title="Meta: 85%" /></div>
      </div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <Seg itens={[['semana', 'Tarefas'], ['blocos', 'Blocos'], ['mes', 'Mês']]} valor={modo} onChange={setModo} />
        {modo !== 'mes' && <div className="daynav">
          <button className="btn sm" onClick={() => setSeg(addD(seg, -7))} aria-label="Semana anterior"><Ico n="left" /></button>
          {seg !== segunda(hoje()) && <button className="btn sm" onClick={() => setSeg(segunda(hoje()))}>Esta semana</button>}
          <button className="btn sm" onClick={() => setSeg(addD(seg, 7))} aria-label="Próxima semana"><Ico n="right" /></button>
        </div>}
      </div>
      {modo === 'semana' ? (
        <>
          <div className="days">
            {Array.from({ length: 7 }, (_, i) => addD(seg, i)).map((d) => {
              const ts = tarefasDoDia(tarefas, d)
              return (
                <div key={d} className={`day ${d === hoje() ? 'today' : ''}`}>
                  <div className="dh"><b className="num">{dt(d).getDate()}</b><span>{DSEM3[dt(d).getDay()]}{d === hoje() ? ' · hoje' : ''}{somaEstimativa(ts) ? ' · ' + fmtMin(somaEstimativa(ts)) : ''}</span>
                    <button className="iconbtn" style={{ marginLeft: 'auto', width: 26, height: 26 }} onClick={() => setNova(d)} aria-label={'Adicionar tarefa em ' + curto(d)}><Ico n="plus" s={14} /></button></div>
                  {ts.length ? ts.map((t) => mini(t, d)) : <div className="small muted">Livre</div>}
                </div>
              )
            })}
          </div>
          {semDia.length > 0 && <><h2>Para esta semana, sem dia <span className="aux">{fmtMin(somaEstimativa(semDia))}</span></h2><div className="listcard"><ul className="tasks">{semDia.map((t) => <TaskRow key={t.id} t={t} data={seg} onAbrir={setEditando} extra={<button className="btn sm" onClick={() => setColocar(t)}>Colocar</button>} />)}</ul></div></>}
          <h2>Por projeto <span className="aux">em ordem de prioridade</span></h2>
          <div className="grid1">
            {projetos.map((p) => {
              const ts = daSemana.filter((t) => tarefaNoProjeto(t, p.id))
              return (
                <div key={p.id} className={`listcard a-${p.area}`} style={{ paddingTop: 12 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Tag a={p.area} /><span style={{ fontFamily: 'var(--serif)', fontSize: 17, minWidth: 0 }}>{p.nome}</span><span className="small muted num" style={{ marginLeft: 'auto' }}>{ts.filter((t) => t.feita).length}/{ts.length}</span></div>
                  {ts.length ? <ul className="tasks">{ts.map((t) => <TaskRow key={t.id} t={t} data={t.data || seg} onAbrir={setEditando} />)}</ul> : <p className="small muted" style={{ margin: '8px 0 12px' }}>Nada planejado para este projeto nesta semana.</p>}
                </div>
              )
            })}
          </div>
        </>
      ) : modo === 'blocos' ? <Blocos seg={seg} onColocar={setColocar} onAbrir={setEditando} /> : <Mes ano={mes[0]} m={mes[1]} setMes={setMes} />}
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
      {nova && <NovaTarefa onFechar={() => setNova(null)} padrao={{ quando: 'data', data: nova }} />}
      {colocar && <ColocarNoDia t={colocar} semanaInicial={seg} onFechar={() => setColocar(null)} />}
      {locar && <LocarEmBlocos t={locar.t} d={locar.d} onAbrir={() => { setEditando(locar.t); setLocar(null) }} onMudarDia={() => { setColocar(locar.t); setLocar(null) }} onFechar={() => setLocar(null)} />}
    </>
  )
}

/** As 3 metas da semana, logo abaixo da foto (tocar no círculo marca como alcançada). */
function MetasSemana({ metas, onMudar, onEditar }) {
  const cheias = metas.filter((x) => x && x.t)
  if (!cheias.length) return <button className="tlink small metas-sem-vazio" onClick={onEditar}>✎ O que quero realizar nesta semana? Escrever 3 metas</button>
  return (
    <div className="metas-sem">
      <span className="eyebrow">Metas da semana</span>
      {metas.map((x, i) => x && x.t ? (
        <div key={i} className={'metas-sem-l' + (x.f ? ' feita' : '')}>
          <button className={'pm-chk' + (x.f ? ' on' : '')} onClick={() => onMudar(metas.map((y, j) => (j === i ? { ...y, f: !y.f } : y)))} aria-label={(x.f ? 'Desmarcar: ' : 'Alcancei: ') + x.t}>{x.f && <Ico n="check" s={11} />}</button>
          <span>{x.t}</span>
        </div>) : null)}
    </div>
  )
}

/** Lápis da foto da semana: trocar a foto e escrever as 3 metas. */
function EditarSemana({ titulo, foto, metas, onFoto, onMetas, onFechar }) {
  const [l, setL] = useState(() => [0, 1, 2].map((i) => ({ t: (metas[i] && metas[i].t) || '', f: !!(metas[i] && metas[i].f) })))
  const set = (i, t) => setL((x) => x.map((y, j) => (j === i ? { ...y, t } : y)))
  return (
    <Sheet titulo={titulo} onFechar={onFechar}>
      <div className="field"><label>Foto da semana</label><div className="inline">{foto && <Img src={foto} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} />}<FotoBotao onFoto={onFoto} rotulo="Trocar foto" estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="field"><label>O que quero realizar nesta semana?</label>
        {l.map((x, i) => <input key={i} type="text" value={x.t} onChange={(e) => set(i, e.target.value)} placeholder={'Meta ' + (i + 1)} aria-label={'Meta ' + (i + 1) + ' da semana'} style={{ marginBottom: 8 }} />)}</div>
      <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={() => { onMetas(l.map((x) => ({ ...x, t: x.t.trim() }))); onFechar() }}>Salvar</button></div>
    </Sheet>
  )
}

function Mes({ ano, m, setMes }) {
  const { lista } = useStore()
  const marcos = lista('marco')
  const comps = useCompromissos()
  const [dia, setDia] = useState(null)
  const [abrir, setAbrir] = useState(null)
  const n = new Date(ano, m + 1, 0).getDate()
  const off = (new Date(ano, m, 1, 12).getDay() + 6) % 7
  const passo = (k) => { const d = new Date(ano, m + k, 1); setMes([d.getFullYear(), d.getMonth()]) }
  const ini = iso(new Date(ano, m, 1, 12)), fim = iso(new Date(ano, m, n, 12))
  const doMes = comps.filter((c) => c.data >= ini && c.data <= fim)
  return (
    <>
      <div className="monthnav"><button className="iconbtn" onClick={() => passo(-1)} aria-label="Mês anterior"><Ico n="left" /></button><b>{MESES[m][0].toUpperCase() + MESES[m].slice(1)} {ano}</b><button className="iconbtn" onClick={() => passo(1)} aria-label="Próximo mês"><Ico n="right" /></button></div>
      <div className="month">
        {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((w) => <div key={w} className="wd">{w}</div>)}
        {Array.from({ length: off }, (_, i) => <div key={'o' + i} className="mc out" />)}
        {Array.from({ length: n }, (_, i) => {
          const s = iso(new Date(ano, m, i + 1, 12))
          const cs = doMes.filter((c) => c.data === s)
          const mk = marcos.filter((x) => x.data === s)
          return (
            <button key={s} type="button" className={`mc ${s === hoje() ? 'today' : ''}`} onClick={() => setDia(s)} aria-label={`${i + 1}: ${cs.length ? cs.map((c) => horaDe(c) + ' ' + c.titulo).join(', ') : 'sem compromissos'}`}>
              <span className="dn">{i + 1}</span>
              <span className="mc-per" aria-hidden="true">{['manha', 'tarde', 'noite'].map((pr) => <span key={pr} className={'mc-faixa ' + pr}>{cs.filter((c) => periodo(c) === pr).slice(0, 3).map((c) => <i key={c.id} />)}</span>)}</span>
              {mk.map((x) => <span key={x.id} className={`mk a-${x.area || 'neutro'}`} title={x.titulo}>⚑</span>)}
            </button>
          )
        })}
      </div>
      <p className="small muted">Cada risquinho é um compromisso: em cima de manhã, no meio à tarde, embaixo à noite. Toque no dia para ver ou marcar. ⚑ marcos dos projetos.</p>
      <h2>Compromissos de {MESES[m]} <span className="aux"><button className="tlink" onClick={() => setAbrir('novo')}>+ compromisso</button></span></h2>
      <div className="cp-lista">
        {doMes.map((c) => <LinhaCompromisso key={c.id} c={c} onAbrir={setAbrir} comDia />)}
        {!doMes.length && <p className="small muted">Nenhum compromisso marcado neste mês.</p>}
      </div>
      {dia && <DiaCompromissos data={dia} onFechar={() => setDia(null)} />}
      {abrir && <EditarCompromisso c={abrir === 'novo' ? null : abrir} data={doMes.length || ini > hoje() ? ini : hoje()} onFechar={() => setAbrir(null)} />}
    </>
  )
}

function Blocos({ seg, onColocar, onAbrir }) {
  const { lista, criar, lote, um, toast } = useStore()
  const [editar, setEditar] = useState(null)
  const [filtro, setFiltro] = useState('todas')
  const tarefas = lista('tarefa')
  const blocos = lista('bloco')
  const padroes = lista('padrao').sort((x, y) => (y.principal ? 1 : 0) - (x.principal ? 1 : 0))
  const cfg = um('semana', seg)
  const atual = cfg ? padroes.find((p) => p.id === cfg.padraoId) : null
  const principal = padroes.find((p) => p.principal) || padroes[0]
  const [trocar, setTrocar] = useState(null)
  const dias = Array.from({ length: 7 }, (_, i) => addD(seg, i))
  const ordemProj = {}
  lista('projeto').sort(porOrdem).forEach((p, i) => { ordemProj[p.id] = i })
  let soltas = aPlanejar(tarefas)
  if (filtro === 'semana') soltas = soltas.filter((t) => t.semana === seg)
  soltas.sort((a, b) => (ordemProj[a.projetoId] ?? 99) - (ordemProj[b.projetoId] ?? 99))

  const futuros = dias.filter((d) => d >= hoje())
  const alvo = futuros.length ? futuros : dias
  const blocosDoPadrao = (p, d) => ((p.dias || {})[String(dt(d).getDay())] || [])
  const diasTxt = (qs) => (qs.length === 1 ? `${DSEM[dt(qs[0]).getDay()].toLowerCase()}, ${curto(qs[0])}` : `${curto(qs[0])} a ${curto(qs[qs.length - 1])}`)
  const passaram = futuros.length > 0 && futuros.length < 7
  function usarPadrao(p, quais = alvo, confirmado = false) {
    const existentes = blocos.filter((b) => quais.includes(b.data))
    if (existentes.length && !confirmado) { setTrocar({ p, quais }); return }
    const ops = existentes.map((b) => ({ op: 'remover', tipo: 'bloco', id: b.id }))
    for (const d of quais) for (const x of blocosDoPadrao(p, d)) ops.push({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { nome: x.nome, area: x.area ?? null, projetoId: x.projetoId || '', ...(x.pomodoro != null ? { pomodoro: x.pomodoro } : {}), inicio: x.inicio, fim: x.fim, data: d, tarefas: [], feito: false } })
    if (quais.length > 1) ops.push({ op: 'criar', tipo: 'semana', id: seg, dados: { padraoId: p.id } })
    lote(ops)
    setTrocar(null)
    const n = ops.filter((o) => o.tipo === 'bloco' && o.op === 'criar').length
    toast(n ? `DRD “${p.nome}” aplicado em ${diasTxt(quais)}: ${n} blocos`
      : `“${p.nome}” não tem blocos para ${diasTxt(quais)}. ${existentes.length ? 'Os blocos desses dias saíram.' : 'Nada mudou.'}`)
  }
  function novoBloco(d) {
    const bs = blocos.filter((b) => b.data === d).sort((a, b) => a.inicio - b.inicio)
    const s = bs.length ? bs[bs.length - 1].fim : 540
    const id = criar('bloco', { data: d, nome: 'Novo bloco', area: 'neutro', inicio: s, fim: s + 60, tarefas: [], feito: false })
    setEditar(id)
  }
  const area = (t) => { const p = t.projetoId ? um('projeto', t.projetoId) : null; return (p && p.area) || t.area || 'neutro' }

  return (
    <>
      <div className="card" style={{ marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="row-actions" style={{ justifyContent: 'space-between' }}><span className="eyebrow">DRD desta semana</span><a className="small" href="#padroes">Editar DRD ›</a></div>
        <div className="chips">
          {padroes.map((p) => <button key={p.id} className="chip" aria-pressed={!!atual && atual.id === p.id} onClick={() => usarPadrao(p)}>{p.nome}{p.principal ? ' ★' : ''}</button>)}
          {!padroes.length && <a className="btn sm pri" href="#padroes"><Ico n="plus" /> Criar um DRD</a>}
        </div>
        <p className="small muted" style={{ margin: 0 }}>{blocos.some((b) => b.data >= seg && b.data <= dias[6])
          ? 'Toque num bloco para editar ou encaixar tarefas. O que você muda aqui vale só para esta semana.'
          : 'Esta semana ainda não tem blocos. Toque num DRD para criar os blocos' + (passaram ? ' dos dias que faltam.' : '.')}</p>
        {passaram && <p className="small muted" style={{ margin: 0 }}>Tocar num DRD agora vale só para {diasTxt(futuros)}; os dias que já passaram ficam como estão. Para planejar a próxima semana, use a seta ›.</p>}
      </div>
      <div className="planejar">
        <section className="aplanejar">
          <h2 style={{ marginTop: 0 }}>A planejar <span className="aux">{soltas.length} · {fmtMin(somaEstimativa(soltas)) || '0 min'}</span></h2>
          <div className="chips" style={{ marginBottom: 8 }}>
            <button className="chip" aria-pressed={filtro === 'todas'} onClick={() => setFiltro('todas')}>Todas sem dia</button>
            <button className="chip" aria-pressed={filtro === 'semana'} onClick={() => setFiltro('semana')}>Marcadas para esta semana</button>
          </div>
          <div className="listcard">
            <ul className="tasks">{soltas.map((t) => (
              <li key={t.id} className={`task a-${area(t)}`}>
                <div className="tt"><button className="tlink tn" onClick={() => onAbrir(t)}>{t.titulo}</button>
                  <span className="meta"><Tag a={area(t)}>{t.projetoId && um('projeto', t.projetoId) ? um('projeto', t.projetoId).nome.split(/[:—]/)[0].trim() : null}</Tag>{t.estimativa > 0 ? <span>⏱ {fmtMin(t.estimativa)}</span> : <span>sem estimativa</span>}</span></div>
                <div className="side-act"><button className="btn sm pri" onClick={() => onColocar(t)}>Colocar</button></div>
              </li>))}
              {!soltas.length && <li className="small muted" style={{ padding: '12px 0' }}>Nenhuma tarefa sem dia. Ao criar uma tarefa, escolha “Planejar depois”.</li>}
            </ul>
          </div>
        </section>
        <section className="days blocos-sem">
          {dias.map((d) => {
            const bs = blocos.filter((b) => b.data === d).sort((a, b) => a.inicio - b.inicio)
            const ts = tarefasDoDia(tarefas, d)
            const emBloco = new Set(bs.flatMap((b) => b.tarefas || []))
            const fora = ts.filter((t) => !emBloco.has(t.id) && !t.recorrencia)
            return (
              <div key={d} className={`day ${d === hoje() ? 'today' : ''}`}>
                <div className="dh"><b className="num">{dt(d).getDate()}</b><span>{DSEM3[dt(d).getDay()]}{somaEstimativa(ts) ? ' · ' + fmtMin(somaEstimativa(ts)) : ''}</span>
                  <button className="iconbtn" style={{ marginLeft: 'auto', width: 26, height: 26 }} onClick={() => novoBloco(d)} aria-label={'Novo bloco em ' + curto(d)}><Ico n="plus" s={14} /></button></div>
                {bs.map((b) => {
                  const tks = (b.tarefas || []).map((id) => tarefas.find((t) => t.id === id)).filter(Boolean)
                  const cap = b.fim - b.inicio, oc = somaEstimativa(tks)
                  return (
                    <button key={b.id} className={`wblk a-${b.area || 'neutro'} ${b.area ? '' : 'respiro'} ${b.projetoId ? '' : 'sem-projeto'}`} style={corBloco(b, um)} onClick={() => setEditar(b.id)}>
                      <span className="wn">{b.nome}</span>
                      <span className="wh num">{hhmm(b.inicio)}–{hhmm(b.fim)} · {tks.length ? `${fmtMin(oc) || '0'} de ${fmtMin(cap)}` : fmtMin(cap)}</span>
                      {tks.map((t) => <span key={t.id} className={`wt ${feitaEm(t, d) ? 'f' : ''}`}>• {t.titulo}</span>)}
                    </button>
                  )
                })}
                {!bs.length && <div className="small muted" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>Sem blocos.{(atual || principal) && blocosDoPadrao(atual || principal, d).length > 0 && <button className="btn sm" onClick={() => usarPadrao(atual || principal, [d], true)}>Usar “{(atual || principal).nome}”</button>}</div>}
                {fora.length > 0 && <div className="sub" style={{ marginTop: 6 }}>Sem bloco: {fora.map((t) => t.titulo).join(', ')}</div>}
              </div>
            )
          })}
        </section>
      </div>
      {editar && <EditarBloco b={blocos.find((x) => x.id === editar)} onFechar={() => setEditar(null)} />}
      {trocar && <Confirmar texto={`Trocar os blocos de ${diasTxt(trocar.quais)} pelo DRD “${trocar.p.nome}”?${trocar.quais.every((d) => !blocosDoPadrao(trocar.p, d).length) ? ` Esse DRD não tem blocos ${trocar.quais.length > 1 ? 'nesses dias' : 'nesse dia'}, então ${trocar.quais.length > 1 ? 'eles ficarão' : 'ele ficará'} sem blocos.` : ''} As tarefas continuam nos dias, só saem dos blocos.`} sim="Trocar" onSim={() => usarPadrao(trocar.p, trocar.quais, true)} onNao={() => setTrocar(null)} />}
    </>
  )
}

/** Em quais blocos do dia a tarefa vai entrar (pode ser mais de um). */
function LocarEmBlocos({ t, d, onAbrir, onMudarDia, onFechar }) {
  const { lista, lote, um, toast } = useStore()
  const blocos = lista('bloco').filter((b) => b.data === d).sort((a, b) => a.inicio - b.inicio)
  const emBloco = (b) => (b.tarefas || []).includes(t.id) || Object.values(b.pomos || {}).some((v) => [v.tarefaId, ...(v.outras || [])].includes(t.id))
  const [sel, setSel] = useState(() => blocos.filter(emBloco).map((b) => b.id))
  function salvar() {
    const ops = []
    for (const b of blocos) {
      const tem = emBloco(b), quer = sel.includes(b.id)
      if (quer && !tem) ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: [...(b.tarefas || []), t.id] } })
      if (!quer && tem) {
        const pomos = {}
        for (const [k, v] of Object.entries(b.pomos || {})) { const ids = [v.tarefaId, ...(v.outras || [])].filter((x) => x && x !== t.id); pomos[k] = { ...v, tarefaId: ids[0] || '', outras: ids.slice(1) } }
        ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: (b.tarefas || []).filter((x) => x !== t.id), pomos } })
      }
    }
    if (ops.length) lote(ops)
    toast(sel.length ? `“${t.titulo}” em ${sel.length} bloco${sel.length > 1 ? 's' : ''}` : `“${t.titulo}” sem horário`)
    onFechar()
  }
  return (
    <Sheet titulo="Em quais blocos?" onFechar={onFechar}>
      <p className="small muted" style={{ marginTop: -6 }}>{t.titulo} · {DSEM[dt(d).getDay()].toLowerCase()}, {curto(d)}</p>
      {blocos.length ? (
        <div className="pm-opts">{blocos.map((b) => (
          <button key={b.id} type="button" className="pm-opt" aria-pressed={sel.includes(b.id)} style={corBloco(b, um)} onClick={() => setSel(sel.includes(b.id) ? sel.filter((x) => x !== b.id) : [...sel, b.id])}>
            <span>{sel.includes(b.id) ? '✓ ' : ''}<b className="num" style={{ fontWeight: 600 }}>{hhmm(b.inicio)}</b> {b.nome}</span><span className="small muted">até {hhmm(b.fim)}</span>
          </button>))}</div>
      ) : <p className="small muted">Este dia ainda não tem blocos. Aplique o DRD em Semana › Blocos ou use “Mudar de dia ou horário”.</p>}
      <p className="small muted">Pode marcar mais de um bloco. Para tirar do horário, desmarque.</p>
      <div className="row-actions" style={{ marginTop: 6 }}>
        <button className="btn sm" onClick={onAbrir}><Ico n="pen" /> Abrir a tarefa</button>
        <button className="btn sm" onClick={onMudarDia}><Ico n="cal" /> Mudar de dia ou horário</button>
      </div>
      <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={salvar}>Salvar</button></div>
    </Sheet>
  )
}
