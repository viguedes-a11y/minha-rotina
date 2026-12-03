// Revisão do dia (o que poderia ter sido melhor + insights) e a lista de insights para consultar,
// que podem virar tarefa ou ideia de projeto. Registros: “diario” (um por data) e “insight”.
import { useState } from 'react'
import { useStore } from '../store'
import { Confirmar, Fotos, Head, Ico, Img, NovaTarefa, Seg, Sheet, Topicos, SecFoto } from '../ui'
import { DSEM, curto, hoje } from '../util'

const rotulo = { tarefa: 'virou tarefa', projeto: 'virou ideia de projeto', arquivado: 'arquivado' }
const dataLonga = (d) => `${DSEM[new Date(d + 'T12:00').getDay()].toLowerCase()}, ${curto(d)}`

/** Cartão de Hoje: revisão do dia. */
export function RevisaoDoDia({ data }) {
  const { um, criar, mudar, lista, toast } = useStore()
  const d = um('diario', data)
  const [melhor, setMelhor] = useState(d ? d.melhor || '' : '')
  const [ins, setIns] = useState('')
  const doDia = lista('insight').filter((x) => x.data === data).sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''))
  function guardarMelhor() {
    const v = melhor.trim()
    if (v === ((d && d.melhor) || '')) return
    d ? mudar('diario', data, { melhor: v }) : criar('diario', { id: data, melhor: v })
    toast('Revisão do dia guardada')
  }
  function addInsight(e) {
    e.preventDefault()
    const t = ins.trim()
    if (!t) return
    criar('insight', { texto: t, data, estado: 'aberto', criadoEm: new Date().toISOString() })
    setIns('')
    toast('Insight guardado em Insights')
  }
  return (
    <>
      <SecFoto chave="sec-revisao"><h2>Revisão do dia <span className="aux"><a href="#insights">insights ›</a></span></h2></SecFoto>
      <div className="card rev-dia">
        <label htmlFor="rd-m" className="small" style={{ fontWeight: 600 }}>O que poderia ter sido melhor?</label>
        <textarea id="rd-m" value={melhor} onChange={(e) => setMelhor(e.target.value)} onBlur={guardarMelhor} placeholder="Sem julgamento: só o que dá para ajustar." rows={2} />
        <label htmlFor="rd-i" className="small" style={{ fontWeight: 600, marginTop: 6 }}>Insight para os próximos dias</label>
        {doDia.length > 0 && <ul className="rev-ins">{doDia.map((x) => <li key={x.id}>✧ {x.texto}</li>)}</ul>}
        <form className="rc-rapido" onSubmit={addInsight} style={{ borderTop: 0, paddingTop: 0 }}>
          <input type="text" id="rd-i" value={ins} onChange={(e) => setIns(e.target.value)} placeholder="Ex.: gravar vídeos de manhã rende mais" />
          <button className="iconbtn" type="submit" aria-label="Guardar insight"><Ico n="plus" s={16} /></button>
        </form>
      </div>
    </>
  )
}

/** Página de Insights: lista para consultar e transformar em tarefa ou projeto, e o diário das revisões. */
export default function Insights({ onMapa }) {
  const { lista, mudar, remover, criar, toast } = useStore()
  const [aba, setAba] = useState('insights')
  const [filtro, setFiltro] = useState('aberto')
  const [tarefa, setTarefa] = useState(null)
  const [apagar, setApagar] = useState(null)
  const [novo, setNovo] = useState('')
  const [abrir, setAbrir] = useState(null)
  const todos = lista('insight').sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''))
  const vis = todos.filter((x) => (filtro === 'aberto' ? (x.estado || 'aberto') === 'aberto' : filtro === 'usado' ? ['tarefa', 'projeto'].includes(x.estado) : x.estado === 'arquivado'))
  const diarios = lista('diario').filter((d) => d.melhor).sort((a, b) => b.id.localeCompare(a.id))
  const n = (f) => todos.filter((x) => (f === 'aberto' ? (x.estado || 'aberto') === 'aberto' : f === 'usado' ? ['tarefa', 'projeto'].includes(x.estado) : x.estado === 'arquivado')).length
  function virarProjeto(x) {
    const id = criar('projeto', { nome: x.texto.slice(0, 80), area: 'trab', estado: 'ideia', resultado: x.descricao || (x.texto.length > 80 ? x.texto : ''), pronto: '', prazo: '', foto: (x.fotos || [])[0] || '', metaId: '', paiId: '', ordem: lista('projeto').length, criadoEm: new Date().toISOString() })
    mudar('insight', x.id, { estado: 'projeto', refId: id })
    toast('Virou ideia de projeto (Projetos › Ideias)')
  }
  function adicionar(e) {
    e.preventDefault()
    const t = novo.trim()
    if (!t) return
    criar('insight', { texto: t, data: hoje(), estado: 'aberto', criadoEm: new Date().toISOString() })
    setNovo('')
  }

  return (
    <>
      <Head eyebrow="Dia a dia" titulo="Insights" q="O que aprendi nos dias, para usar depois" onMapa={onMapa} foto="insights" />
      <div className="toolbar" style={{ marginTop: -6 }}><Seg itens={[['insights', 'Insights'], ['diario', 'Revisões dos dias']]} valor={aba} onChange={setAba} /></div>
      {aba === 'insights' ? (
        <>
          <form className="captura" onSubmit={adicionar}>
            <input type="text" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Novo insight" aria-label="Novo insight" />
            <button className="btn pri" type="submit"><Ico n="plus" /> Guardar</button>
          </form>
          <div className="chips" style={{ marginTop: 12 }}>
            {[['aberto', 'Para pensar'], ['usado', 'Já viraram algo'], ['arquivado', 'Arquivados']].map(([k, l]) => <button key={k} className="chip" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{l} <span className="small muted">{n(k)}</span></button>)}
          </div>
          <div className="ins-lista">
            {vis.map((x) => {
              const top = x.topicos || []
              return (
                <button key={x.id} type="button" className="card ins ins-linha" onClick={() => setAbrir(x)}>
                  <span className="ins-c">
                    <span className="ins-t">{x.texto}</span>
                    {x.descricao && <span className="ins-d">{x.descricao}</span>}
                    <span className="small muted">{[x.data ? dataLonga(x.data) : '', top.length ? `☑ ${top.filter((t) => t.f).length}/${top.length}` : '', x.estado && x.estado !== 'aberto' ? rotulo[x.estado] : ''].filter(Boolean).join(' · ')}</span>
                  </span>
                  {(x.fotos || []).length > 0 && <span className="ins-foto"><Img src={x.fotos[0]} />{x.fotos.length > 1 && <i>{x.fotos.length}</i>}</span>}
                </button>
              )
            })}
            {!vis.length && <div className="vazio">{filtro === 'aberto' ? 'Nenhum insight para pensar. Eles chegam da revisão do dia, em Hoje, ou do campo acima.' : 'Nada aqui ainda.'}</div>}
          </div>
        </>
      ) : (
        <div className="ins-lista">
          {diarios.map((d) => (
            <div key={d.id} className="card ins">
              <span className="eyebrow">{dataLonga(d.id)}</span>
              <p className="ins-t" style={{ marginTop: 4 }}>{d.melhor}</p>
              {todos.filter((x) => x.data === d.id).map((x) => <p key={x.id} className="small muted" style={{ margin: '4px 0 0' }}>✧ {x.texto}</p>)}
            </div>
          ))}
          {!diarios.length && <div className="vazio">Ainda sem revisões. Preencha “O que poderia ter sido melhor?” no fim do dia, em Hoje.</div>}
        </div>
      )}
      {abrir && <EditarInsight x={abrir} onFechar={() => setAbrir(null)} onTarefa={(x) => { setAbrir(null); setTarefa(x) }} onProjeto={(x) => { setAbrir(null); virarProjeto(x) }} onApagar={(x) => { setAbrir(null); setApagar(x) }} />}
      {tarefa && <NovaTarefa onFechar={() => setTarefa(null)} padrao={{ titulo: tarefa.texto, descricao: tarefa.descricao || '', topicos: tarefa.topicos || [], fotos: tarefa.fotos || [], quando: 'planejar', aoCriar: (id) => { mudar('insight', tarefa.id, { estado: 'tarefa', refId: id }); toast('Insight virou tarefa') } }} />}
      {apagar && <Confirmar texto="Excluir este insight?" onSim={() => { remover('insight', apagar.id); setApagar(null) }} onNao={() => setApagar(null)} />}
    </>
  )
}

/** Abrir um insight: título, descrição, checklist e fotos; e daqui ele vira tarefa ou ideia de projeto. */
function EditarInsight({ x, onFechar, onTarefa, onProjeto, onApagar }) {
  const { mudar } = useStore()
  const [f, setF] = useState({ texto: x.texto || '', descricao: x.descricao || '', topicos: x.topicos || [], fotos: x.fotos || [] })
  const set = (k, v) => setF((y) => ({ ...y, [k]: v }))
  const dados = () => ({ ...f, texto: f.texto.trim() || x.texto, descricao: f.descricao.trim() })
  const salvar = () => mudar('insight', x.id, dados())
  const aberto = (x.estado || 'aberto') === 'aberto'
  return (
    <Sheet titulo="Insight" onFechar={() => { salvar(); onFechar() }}>
      <div className="field"><label htmlFor="in-t">Título</label><input type="text" id="in-t" value={f.texto} onChange={(e) => set('texto', e.target.value)} /></div>
      <div className="field"><label htmlFor="in-d">Descrição</label><textarea id="in-d" value={f.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="O que pensei, de onde veio a ideia…" /></div>
      <div className="field"><Topicos rotulo="Checklist" lista={f.topicos} onChange={(v) => set('topicos', v)} /></div>
      <div className="field"><label>Fotos</label><Fotos lista={f.fotos} onChange={(v) => set('fotos', v)} /></div>
      <span className="small muted">{x.data ? dataLonga(x.data) : ''}{!aberto ? ' · ' + rotulo[x.estado] : ''}</span>
      <div className="ins-acoes" style={{ marginTop: 12 }}>
        {aberto ? <>
          <button className="btn sm" onClick={() => { salvar(); onTarefa({ ...x, ...dados() }) }}>Virar tarefa</button>
          <button className="btn sm" onClick={() => { salvar(); onProjeto({ ...x, ...dados() }) }}>Virar ideia de projeto</button>
          <button className="btn sm" onClick={() => { mudar('insight', x.id, { ...dados(), estado: 'arquivado' }); onFechar() }}>Arquivar</button>
        </> : <button className="btn sm" onClick={() => { mudar('insight', x.id, { ...dados(), estado: 'aberto' }); onFechar() }}>Voltar para pensar</button>}
        <button className="btn sm" onClick={() => onApagar(x)}><Ico n="trash" s={14} /> Excluir</button>
      </div>
      <div className="navrow"><span /><button className="btn pri" onClick={() => { salvar(); onFechar() }}>Salvar</button></div>
    </Sheet>
  )
}
