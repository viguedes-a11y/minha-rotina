import { useState } from 'react'
import { useStore } from '../store'
import { EditarTarefa, Head, Ico, Img, NovaTarefa, Seg, Sheet, TaskRow, Confirmar, useTarefa } from '../ui'
import { AREAS, addD, cicloAtual, curto, dur, hhmm, hoje, longo, minutosAgora, saudacao, segunda, tarefasDoDia, feitaEm, novoId } from '../util'

const PX = 1.2

export default function Hoje({ onMapa, ir }) {
  const { lista, um, mudar } = useStore()
  const [data, setData] = useState(hoje())
  const [modo, setModo] = useState('lista')
  const [editando, setEditando] = useState(null)
  const [nova, setNova] = useState(false)
  const tarefas = lista('tarefa')
  const doDia = tarefasDoDia(tarefas, data)
  const pri = doDia.filter((t) => t.prioridade && !t.recorrencia)
  const outras = doDia.filter((t) => !(t.prioridade && !t.recorrencia)).sort((a, b) => Number(feitaEm(a, data)) - Number(feitaEm(b, data)))
  const ehHoje = data === hoje()
  const atrasadas = ehHoje ? tarefas.filter((t) => !t.recorrencia && !t.entrada && t.data && t.data < data && !t.feita) : []
  const visao = um('visao', 'principal')
  const c = cicloAtual(lista('ciclo'), data)
  const semanaTxt = c.ciclo ? ` · semana ${c.semana} de 12` : ''
  const revisada = lista('revisao').some((r) => r.semana === segunda(data))
  const dow = new Date(data + 'T12:00').getDay()

  const prio = pri.length
  return (
    <div className="painel">
      <div className="col">
        <Head eyebrow={longo(data) + semanaTxt} titulo={ehHoje ? 'Meu painel' : longo(data).split(',')[0]} q="Com calma, um passo de cada vez" onMapa={onMapa} />
        <div className="hello">
          <div className="foto"><Img src={(visao && visao.fotoPainel) || '/fotos/flores.jpg'} /></div>
          <div className="txt">
            <div className="oi">{saudacao()} <span style={{ fontSize: 20, color: 'var(--ink-2)' }}>♡</span></div>
            <blockquote>“{(visao && visao.frase) || 'Escolho com calma e levo até o fim o que começo.'}”</blockquote>
            <div className="dchips">
              <div className="dchip"><Ico n="cal" s={12} /> <b>{longo(data).split(',')[0]}</b>{longo(data).split(', ')[1]}</div>
              <div className="dchip"><Ico n="ciclo" s={12} /> <b>{c.ciclo ? `Semana ${c.semana} de 12` : 'Ciclo'}</b>{c.ciclo ? c.ciclo.nome : c.proximo ? 'começa ' + curto(c.proximo.inicio) : 'sem ciclo'}</div>
              <div className="dchip"><Ico n="star" s={12} /> <b>{prio} de 3</b>prioridades</div>
            </div>
          </div>
        </div>

        <h2>Atalhos</h2>
        <div className="tiles">
          {[['visao', '/fotos/casa.jpg', 'Visão'], ['ciclo', '/fotos/planner.jpg', 'Ciclo'], ['projetos', '/fotos/notas.jpg', 'Projetos'], ['semana', '/fotos/cafe.jpg', 'Semana'],
            ['habitos', '/fotos/vasos.jpg', 'Hábitos'], ['revisao', '/fotos/caneta.jpg', 'Revisão'], ['#tempo', '/fotos/vela.jpg', 'Meu dia'], ['#nova', '/fotos/cha.jpg', 'Tarefa']].map(([r, f, l]) => (
            <a key={r} className="tile" href={r.startsWith('#') ? undefined : '#' + r} role={r.startsWith('#') ? 'button' : undefined} tabIndex={0}
              onClick={(e) => { if (r === '#tempo') { e.preventDefault(); setModo('tempo') } if (r === '#nova') { e.preventDefault(); setNova(true) } }}>
              <Img src={f} /><span><Ico n={r === '#tempo' ? 'hoje' : r === '#nova' ? 'plus' : r} />{l}</span>
            </a>
          ))}
        </div>

        <div className="toolbar" style={{ marginTop: 26, justifyContent: 'space-between' }}>
          <Seg itens={[['lista', 'Lista'], ['tempo', 'Linha do tempo']]} valor={modo} onChange={setModo} />
          <div className="daynav">
            <button className="btn sm" onClick={() => setData(addD(data, -1))} aria-label="Dia anterior"><Ico n="left" /></button>
            {!ehHoje && <button className="btn sm" onClick={() => setData(hoje())}>Hoje</button>}
            <button className="btn sm" onClick={() => setData(addD(data, 1))} aria-label="Próximo dia"><Ico n="right" /></button>
          </div>
        </div>

        {modo === 'lista' ? (
          <>
            <h2>Prioridades <span className="aux">{pri.length} de 3</span></h2>
            {pri.length ? <ul className="tasks pri-cards">{pri.map((t) => <TaskRow key={t.id} t={t} data={data} estrela todasDoDia={doDia} onAbrir={setEditando} />)}</ul>
              : <p className="muted small">Toque na estrela de uma tarefa para torná-la prioridade. No máximo 3 por dia.</p>}
            <h2>{ehHoje ? 'Também hoje' : 'Também neste dia'}</h2>
            {outras.length ? <div className="listcard"><ul className="tasks">{outras.map((t) => <TaskRow key={t.id} t={t} data={data} estrela todasDoDia={doDia} onAbrir={setEditando} />)}</ul></div>
              : <div className="vazio">Nada mais planejado.<button className="btn sm" onClick={() => setNova(true)}><Ico n="plus" /> Adicionar tarefa</button></div>}
            {atrasadas.length > 0 && <>
              <h2>Atrasadas <span className="aux">{atrasadas.length}</span></h2>
              <div className="listcard"><ul className="tasks">{atrasadas.map((t) => <TaskRow key={t.id} t={t} data={t.data} mostrarAtraso onAbrir={setEditando}
                extra={<button className="btn sm" onClick={() => mudar('tarefa', t.id, { data: hoje() })}>Fazer hoje</button>} />)}</ul></div>
            </>}
            {(dow === 0 || dow === 6) && ehHoje && !revisada && (
              <div className="notice"><Img className="ph" src="/fotos/caneta.jpg" /><div className="t"><b style={{ fontWeight: 600 }}>Revisão semanal</b><div className="small muted">Feche a semana e planeje a próxima. Uns 25 minutos.</div></div><button className="btn sm" onClick={() => ir('revisao')}>Começar</button></div>
            )}
          </>
        ) : <LinhaDoTempo data={data} doDia={doDia} />}
      </div>

      <aside className="col">
        <h2>Lembrete do dia</h2>
        <div className="affirm"><p>{AFIRMACOES[Math.floor(new Date(data + 'T12:00').getTime() / 86400000) % AFIRMACOES.length]}</p><span className="heart">♡</span></div>
        <Cuidados data={data} recorrentes={doDia.filter((t) => t.recorrencia)} />
        <h2>Mural</h2>
        <div className="mural">{((visao && visao.mural && visao.mural.length ? visao.mural : MURAL_PADRAO)).slice(0, 9).map((u, i) => <div key={i} className="mural-item"><Img src={u} /></div>)}</div>
        <p className="script mural-cap">foco no que importa ♡</p>
        <Marcos />
      </aside>
      <div className="banner" style={{ gridColumn: '1 / -1' }}><Img src="/fotos/planta.jpg" /><div className="t"><p>Um passo de cada vez,<br />com calma e até o fim.</p><span className="heart" style={{ color: 'var(--ink-2)' }}>♡</span></div></div>
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
      {nova && <NovaTarefa onFechar={() => setNova(false)} padrao={{ quando: ehHoje ? 'hoje' : 'data', data }} />}
    </div>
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

function Cuidados({ data, recorrentes }) {
  const { lista, criar, remover } = useStore()
  const { alternar } = useTarefa()
  const habitos = lista('habito').filter((h) => h.ativo !== false).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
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
      <h2>Cuidados de hoje</h2>
      <ul className="log">
        {habitos.map((h) => { const v = regs[h.id] || 0; return (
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
      <h2>Próximos marcos</h2>
      <ul className="log">{ms.map((m) => <li key={m.id}><span className="n">{m.titulo}</span><span className="small muted num">{curto(m.data)}</span></li>)}</ul>
    </>
  )
}

function LinhaDoTempo({ data, doDia }) {
  const { lista, criar, mudar, remover, lote, toast } = useStore()
  const [sel, setSel] = useState(null)
  const [cascata, setCascata] = useState(true)
  const [editar, setEditar] = useState(null)
  const [conf, setConf] = useState(null)
  const blocos = lista('bloco').filter((b) => b.data === data).sort((a, b) => a.inicio - b.inicio)
  const modelos = lista('modelo_dia')
  const ehHoje = data === hoje()
  const ini = Math.min(420, ...blocos.map((b) => b.inicio))
  const fim = Math.max(1260, ...blocos.map((b) => b.fim))
  const agora = minutosAgora()
  const b = blocos.find((x) => x.id === sel)

  function aplicarModelo(m) {
    lote(m.blocos.map((x) => ({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { ...x, data, tarefas: [], feito: false } })))
    toast('Modelo “' + m.nome + '” aplicado')
  }
  function salvarModelo() {
    criar('modelo_dia', { nome: 'Meu dia ' + (modelos.length + 1), blocos: blocos.map(({ nome, area, inicio, fim }) => ({ nome, area, inicio, fim })) })
    toast('Dia salvo como modelo')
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
          {blocos.length > 0 && <button className="btn sm" onClick={salvarModelo}>Salvar como modelo</button>}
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
            {modelos.map((m) => <button key={m.id} className="btn sm pri" onClick={() => aplicarModelo(m)}>Usar “{m.nome}”</button>)}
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
              <button key={x.id} className={`blk a-${x.area || 'neutro'} ${x.area ? '' : 'respiro'} ${sel === x.id ? 'sel' : ''} ${x.feito ? 'feito' : ''}`}
                style={{ top: (x.inicio - ini) * PX + 1, height: h }} onClick={() => setSel(sel === x.id ? null : x.id)} aria-label={`${x.nome}, ${hhmm(x.inicio)} a ${hhmm(x.fim)}`}>
                <span className="bn">{x.nome}</span><span className="bh">{hhmm(x.inicio)} – {hhmm(x.fim)} · {dur(x.fim - x.inicio)}</span>
                {h > 62 && tks.length > 0 && <ul>{tks.map((t) => <li key={t.id} className={feitaEm(t, data) ? 'f' : ''}>○ {t.titulo}</li>)}</ul>}
              </button>
            )
          })}
          {ehHoje && agora >= ini && agora <= fim && <div className="now" style={{ top: (agora - ini) * PX }}><span>agora {hhmm(agora)}</span></div>}
        </div>
      )}
      {editar && <EditarBloco b={lista('bloco').find((x) => x.id === editar)} doDia={doDia} onFechar={() => setEditar(null)} />}
      {conf && <Confirmar texto="Excluir este bloco?" onSim={() => { remover('bloco', conf); setSel(null); setConf(null) }} onNao={() => setConf(null)} />}
    </>
  )
}

const paraMin = (v) => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + m }

function EditarBloco({ b, doDia, onFechar }) {
  const { mudar } = useStore()
  const [f, setF] = useState(() => b ? { nome: b.nome, area: b.area || '', inicio: hhmm(b.inicio), fim: hhmm(b.fim), tarefas: b.tarefas || [] } : null)
  if (!b || !f) return null
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  function salvar() {
    const i = paraMin(f.inicio), e = Math.max(paraMin(f.fim), i + 15)
    mudar('bloco', b.id, { nome: f.nome.trim() || 'Bloco', area: f.area || null, inicio: i, fim: e, tarefas: f.tarefas })
    onFechar()
  }
  return (
    <Sheet titulo="Bloco de tempo" onFechar={onFechar}>
      <div className="field"><label htmlFor="eb-n">Nome</label><input type="text" id="eb-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} /></div>
      <div className="field"><label>Área</label><div className="chips">
        {Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={f.area === k} onClick={() => set('area', k)}><i className="dot" />{l}</button>)}
        <button type="button" className="chip" aria-pressed={f.area === 'neutro'} onClick={() => set('area', 'neutro')}>Geral</button>
        <button type="button" className="chip" aria-pressed={!f.area} onClick={() => set('area', '')}>Pausa</button>
      </div></div>
      <div className="field"><label>Horário</label><div className="inline"><input type="time" value={f.inicio} onChange={(e) => set('inicio', e.target.value)} aria-label="Início" style={{ width: 130 }} /> até <input type="time" value={f.fim} onChange={(e) => set('fim', e.target.value)} aria-label="Fim" style={{ width: 130 }} /></div></div>
      <div className="field"><label>Tarefas deste bloco</label>
        {doDia.length ? doDia.map((t) => <label key={t.id} className="chk-sm" style={{ padding: '4px 0' }}><input type="checkbox" checked={f.tarefas.includes(t.id)} onChange={() => set('tarefas', f.tarefas.includes(t.id) ? f.tarefas.filter((x) => x !== t.id) : [...f.tarefas, t.id])} /> {t.titulo}</label>)
          : <span className="small muted">Nenhuma tarefa neste dia ainda.</span>}
      </div>
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>Salvar</button></div>
    </Sheet>
  )
}
