import { useState } from 'react'
import { useStore } from '../store'
import { EditarTarefa, Head, Ico, NovaTarefa, Seg, Tag, TaskRow, useTarefa } from '../ui'
import { DSEM3, MESES, addD, cicloAtual, curto, dt, execucao, feitaEm, hoje, iso, porOrdem, segunda, tarefasDaSemana, tarefasDoDia } from '../util'

export default function Semana({ onMapa }) {
  const { lista, um } = useStore()
  const [seg, setSeg] = useState(segunda(hoje()))
  const [modo, setModo] = useState('semana')
  const [mes, setMes] = useState(() => { const d = new Date(); return [d.getFullYear(), d.getMonth()] })
  const [editando, setEditando] = useState(null)
  const [nova, setNova] = useState(null)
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
      <Head eyebrow={c.ciclo ? `${c.ciclo.nome} · semana ${c.semana} de 12` : 'Semana'} titulo={titulo} q="O que preciso executar" onMapa={onMapa} />
      <div className="card exec">
        <div className="big num">{e.pct}%</div>
        <div><b style={{ fontWeight: 600 }}>Índice de execução</b> <span className="small muted num">· {e.f} de {e.n} tarefas</span></div>
        <div className="bar" style={{ '--c': 'var(--fin)' }}><i style={{ width: e.pct + '%' }} /><span className="goal" style={{ left: '85%' }} title="Meta: 85%" /></div>
      </div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <Seg itens={[['semana', 'Semana'], ['mes', 'Mês']]} valor={modo} onChange={setModo} />
        {modo === 'semana' && <div className="daynav">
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
                  <div className="dh"><b className="num">{dt(d).getDate()}</b><span>{DSEM3[dt(d).getDay()]}{d === hoje() ? ' · hoje' : ''}</span>
                    <button className="iconbtn" style={{ marginLeft: 'auto', width: 26, height: 26 }} onClick={() => setNova(d)} aria-label={'Adicionar tarefa em ' + curto(d)}><Ico n="plus" s={14} /></button></div>
                  {ts.length ? ts.map((t) => mini(t, d)) : <div className="small muted">Livre</div>}
                </div>
              )
            })}
          </div>
          {semDia.length > 0 && <><h2>Sem dia definido</h2><div className="listcard"><ul className="tasks">{semDia.map((t) => <TaskRow key={t.id} t={t} data={seg} onAbrir={setEditando} />)}</ul></div></>}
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
      ) : <Mes ano={mes[0]} m={mes[1]} setMes={setMes} />}
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
      {nova && <NovaTarefa onFechar={() => setNova(null)} padrao={{ quando: 'data', data: nova }} />}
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
