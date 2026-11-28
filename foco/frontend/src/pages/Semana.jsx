import { useState } from 'react'
import { useStore } from '../store'
import { ColocarNoDia, EditarTarefa, Head, Ico, NovaTarefa, Seg, Tag, TaskRow, useTarefa } from '../ui'
import { EditarBloco } from './Hoje'
import { DSEM3, MESES, aPlanejar, addD, cicloAtual, curto, dt, execucao, feitaEm, fmtMin, hhmm, hoje, iso, novoId, porOrdem, rotuloSemana, segunda, somaEstimativa, tarefasDaSemana, tarefasDoDia } from '../util'

export default function Semana({ onMapa }) {
  const { lista, um } = useStore()
  const [seg, setSeg] = useState(segunda(hoje()))
  const [modo, setModo] = useState('semana')
  const [mes, setMes] = useState(() => { const d = new Date(); return [d.getFullYear(), d.getMonth()] })
  const [editando, setEditando] = useState(null)
  const [nova, setNova] = useState(null)
  const [colocar, setColocar] = useState(null)
  const { alternar } = useTarefa()
  const tarefas = lista('tarefa')
  const e = execucao(tarefas, seg)
  const fimSem = addD(seg, 6)
  const c = cicloAtual(lista('ciclo'), seg)
  const titulo = `${dt(seg).getDate()}${dt(seg).getMonth() !== dt(fimSem).getMonth() ? ' de ' + MESES[dt(seg).getMonth()] : ''} a ${dt(fimSem).getDate()} de ${MESES[dt(fimSem).getMonth()]}`
  const semDia = tarefas.filter((t) => !t.entrada && !t.recorrencia && !t.data && t.semana === seg)
  const daSemana = tarefasDaSemana(tarefas, seg)
  const projetos = lista('projeto').filter((p) => p.estado === 'ativo').sort(porOrdem)

  const mini = (t, data) => {
    const p = t.projetoId ? um('projeto', t.projetoId) : null
    const a = (p && p.area) || t.area || 'neutro'
    return (
      <div key={t.id + data} className={`mini a-${a} ${feitaEm(t, data) ? 'done' : ''}`}>
        <button className="chk" onClick={() => alternar(t, data)} aria-label={'Concluir: ' + t.titulo}><Ico n="check" /></button>
        <button className="tlink" style={{ fontSize: 13 }} onClick={() => setEditando(t)}>{t.recorrencia ? '↻ ' : ''}{t.titulo}</button>
      </div>
    )
  }

  return (
    <>
      <Head eyebrow={c.ciclo ? `${c.ciclo.nome} · ${rotuloSemana(c)}` : 'Semana'} titulo={titulo} q="O que preciso executar" onMapa={onMapa} />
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
              const ts = daSemana.filter((t) => t.projetoId === p.id)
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
    </>
  )
}

function Mes({ ano, m, setMes }) {
  const { lista, um } = useStore()
  const tarefas = lista('tarefa')
  const marcos = lista('marco')
  const n = new Date(ano, m + 1, 0).getDate()
  const off = (new Date(ano, m, 1, 12).getDay() + 6) % 7
  const passo = (k) => { const d = new Date(ano, m + k, 1); setMes([d.getFullYear(), d.getMonth()]) }
  const area = (t) => { const p = t.projetoId ? um('projeto', t.projetoId) : null; return (p && p.area) || t.area || 'neutro' }
  return (
    <>
      <div className="monthnav"><button className="iconbtn" onClick={() => passo(-1)} aria-label="Mês anterior"><Ico n="left" /></button><b>{MESES[m][0].toUpperCase() + MESES[m].slice(1)} {ano}</b><button className="iconbtn" onClick={() => passo(1)} aria-label="Próximo mês"><Ico n="right" /></button></div>
      <div className="month">
        {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((w) => <div key={w} className="wd">{w}</div>)}
        {Array.from({ length: off }, (_, i) => <div key={'o' + i} className="mc out" />)}
        {Array.from({ length: n }, (_, i) => {
          const s = iso(new Date(ano, m, i + 1, 12))
          const ts = tarefas.filter((t) => !t.recorrencia && t.data === s)
          const mk = marcos.filter((x) => x.data === s)
          return (
            <div key={s} className={`mc ${s === hoje() ? 'today' : ''}`}>
              <span className="dn">{i + 1}</span>
              <div className="dots">{ts.slice(0, 12).map((t) => <i key={t.id} className={`dot a-${area(t)}`} />)}</div>
              {mk.map((x) => <span key={x.id} className={`mk a-${x.area || 'neutro'}`} title={x.titulo}>⚑ {x.titulo}</span>)}
            </div>
          )
        })}
      </div>
      <p className="small muted">Pontos: tarefas do dia, na cor da área. ⚑ Marcos dos projetos.</p>
    </>
  )
}

function Blocos({ seg, onColocar, onAbrir }) {
  const { lista, criar, lote, um, toast } = useStore()
  const [editar, setEditar] = useState(null)
  const [filtro, setFiltro] = useState('todas')
  const tarefas = lista('tarefa')
  const blocos = lista('bloco')
  const modelos = lista('modelo_dia')
  const dias = Array.from({ length: 7 }, (_, i) => addD(seg, i))
  const ordemProj = {}
  lista('projeto').sort(porOrdem).forEach((p, i) => { ordemProj[p.id] = i })
  let soltas = aPlanejar(tarefas)
  if (filtro === 'semana') soltas = soltas.filter((t) => t.semana === seg)
  soltas.sort((a, b) => (ordemProj[a.projetoId] ?? 99) - (ordemProj[b.projetoId] ?? 99))

  function aplicar(m, quais) {
    const ops = []
    for (const d of quais) {
      if (blocos.some((b) => b.data === d)) continue
      for (const x of m.blocos) ops.push({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { ...x, data: d, tarefas: [], feito: false } })
    }
    if (!ops.length) { toast('Esses dias já têm blocos'); return }
    lote(ops); toast('Modelo aplicado')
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
      {!blocos.some((b) => b.data >= seg && b.data <= dias[6]) ? (
        <div className="card" style={{ marginBottom: 14 }}>
          <h3>Esta semana ainda não tem blocos</h3>
          <p className="muted small">Blocos são faixas de horário do dia (ex.: Trabalho profundo 9h–11h30). Depois você encaixa as tarefas dentro deles.</p>
          <div className="row-actions" style={{ marginTop: 10 }}>
            {modelos.map((m) => <button key={m.id} className="btn sm pri" onClick={() => aplicar(m, dias.slice(0, 5))}>Usar “{m.nome}” de seg a sex</button>)}
            <button className="btn sm" onClick={() => novoBloco(dias.find((d) => d >= hoje()) || dias[0])}><Ico n="plus" /> Criar um bloco</button>
          </div>
        </div>
      ) : (
        <div className="row-actions" style={{ marginBottom: 12 }}>
          {modelos.map((m) => <button key={m.id} className="btn sm" onClick={() => aplicar(m, dias.slice(0, 5))}>Usar “{m.nome}” nos dias vazios</button>)}
          <span className="small muted">Toque num bloco para editar ou encaixar tarefas.</span>
        </div>
      )}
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
                    <button key={b.id} className={`wblk a-${b.area || 'neutro'} ${b.area ? '' : 'respiro'}`} onClick={() => setEditar(b.id)}>
                      <span className="wn">{b.nome}</span>
                      <span className="wh num">{hhmm(b.inicio)}–{hhmm(b.fim)}{tks.length ? ` · ${fmtMin(oc) || '0'} de ${fmtMin(cap)}` : ''}</span>
                      {tks.map((t) => <span key={t.id} className={`wt ${feitaEm(t, d) ? 'f' : ''}`}>• {t.titulo}</span>)}
                    </button>
                  )
                })}
                {!bs.length && <div className="small muted" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>Sem blocos.{modelos[0] && <button className="btn sm" onClick={() => aplicar(modelos[0], [d])}>Usar modelo</button>}</div>}
                {fora.length > 0 && <div className="sub" style={{ marginTop: 6 }}>Sem bloco: {fora.map((t) => t.titulo).join(', ')}</div>}
              </div>
            )
          })}
        </section>
      </div>
      {editar && <EditarBloco b={blocos.find((x) => x.id === editar)} onFechar={() => setEditar(null)} />}
    </>
  )
}
