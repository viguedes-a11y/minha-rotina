import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, curto, hoje, porOrdem, progressoProjeto } from '../util'
import { Bar, Confirmar, EditarTarefa, FotoBotao, Head, Ico, Img, NovaTarefa, Sheet, Tag, TaskRow, SeletorCor, corVars, CORES } from '../ui'

export default function Projetos({ onMapa }) {
  const { lista, lote, mudar } = useStore()
  const [aberto, setAberto] = useState(null)
  const [form, setForm] = useState(null)
  const todos = lista('projeto')
  const tarefas = lista('tarefa')
  const ativos = todos.filter((p) => p.estado === 'ativo' && !p.paiId).sort(porOrdem)
  const grupos = [['ideia', 'Ideias'], ['pausado', 'Pausados'], ['concluido', 'Concluídos']]

  function ordem(i, k) {
    const j = i + k
    if (j < 0 || j >= ativos.length) return
    const nova = [...ativos];[nova[i], nova[j]] = [nova[j], nova[i]]
    lote(nova.map((p, n) => ({ op: 'mudar', tipo: 'projeto', id: p.id, dados: { ordem: n } })))
  }

  return (
    <>
      <Head eyebrow={`${ativos.length} ativos · sem limite`} titulo="Projetos" q="O que preciso construir" onMapa={onMapa}
        botoes={<button className="rbtn" onClick={() => setForm({})} aria-label="Novo projeto" title="Novo projeto"><Ico n="plus" /></button>} />
      <h2>Ativos <span className="aux">ordem de prioridade</span></h2>
      <div className="plist">
        {ativos.map((p, i) => {
          const pr = progressoProjeto(tarefas, p.id)
          const subs = todos.filter((s) => s.paiId === p.id)
          return (
            <div key={p.id} className={`pcard a-${p.area}`} style={corVars(p.cor)}>
              <div className="pthumb">{p.foto ? <Img src={p.foto} /> : <div className="vazio-f" />}<span className="pt-lapis"><FotoBotao icone rotulo="Trocar foto do projeto" onFoto={(u) => mudar('projeto', p.id, { foto: u })} /></span></div>
              <div className="pm">
                <span className="small muted">{i + 1}º · <Tag a={p.area} />{subs.length > 0 && ` · ${subs.length} subprojeto${subs.length > 1 ? 's' : ''}`}</span>
                <button className="pn" onClick={() => setAberto(p.id)}>{p.nome}</button>
                <div className="row"><Bar v={pr || 0} a={p.area} /><span className="num">{pr == null ? 'sem tarefas' : pr + '%'}</span>{p.prazo && <span className="num">até {curto(p.prazo)}</span>}</div>
              </div>
              <div className="ord">
                <button className="iconbtn" onClick={() => ordem(i, -1)} disabled={i === 0} style={i === 0 ? { opacity: 0.25 } : undefined} aria-label="Subir prioridade"><Ico n="up" /></button>
                <button className="iconbtn" onClick={() => ordem(i, 1)} disabled={i === ativos.length - 1} style={i === ativos.length - 1 ? { opacity: 0.25 } : undefined} aria-label="Descer prioridade"><Ico n="down" /></button>
              </div>
            </div>
          )
        })}
        {!ativos.length && <div className="vazio">Nenhum projeto ativo.<button className="btn sm" onClick={() => setForm({})}><Ico n="plus" /> Novo projeto</button></div>}
      </div>
      <div style={{ marginTop: 26 }}>
        {grupos.map(([estado, titulo]) => {
          const ps = todos.filter((p) => p.estado === estado && !p.paiId)
          return (
            <details key={estado} className="grp">
              <summary>{titulo} <span className="aux">{ps.length}</span></summary>
              <ul className="plain">
                {ps.map((p) => <li key={p.id} className={`a-${p.area}`}><Tag a={p.area} /><button className="tlink" onClick={() => setAberto(p.id)}>{p.nome}</button>{p.motivo && <span className="small muted">· {p.motivo}</span>}</li>)}
                {!ps.length && <li className="small muted">Nada aqui.</li>}
                {estado === 'ideia' && <li><button className="btn sm" onClick={() => setForm({ estado: 'ideia' })}><Ico n="plus" /> Nova ideia</button></li>}
              </ul>
            </details>
          )
        })}
      </div>
      {aberto && <DetalheProjeto id={aberto} onFechar={() => setAberto(null)} onEditar={(p) => setForm(p)} onAbrir={setAberto} />}
      {form && <FormProjeto p={form} onFechar={() => setForm(null)} />}
    </>
  )
}

export function FormProjeto({ p, onFechar }) {
  const { criar, mudar, lista } = useStore()
  const novo = !p.id
  const [f, setF] = useState(() => ({ cor: p.cor || (p.id ? '' : (CORES.find((c) => !lista('projeto').some((x) => x.cor === c)) || CORES[0])), nome: p.nome || '', area: p.area || 'trab', estado: p.estado || 'ativo', metaId: p.metaId || '', resultado: p.resultado || '', pronto: p.pronto || '', prazo: p.prazo || '', foto: p.foto || '', paiId: p.paiId || '' }))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const metas = lista('meta').sort((a, b) => (a.ano + (a.ordem ?? 0) < b.ano + (b.ordem ?? 0) ? -1 : 1))
  const pais = lista('projeto').filter((x) => !x.paiId && x.id !== p.id && x.estado !== 'concluido').sort(porOrdem)
  function salvar() {
    if (!f.nome.trim()) return
    const dados = { ...f, nome: f.nome.trim() }
    if (novo) criar('projeto', { ...dados, ordem: lista('projeto').length, criadoEm: new Date().toISOString() })
    else mudar('projeto', p.id, dados)
    onFechar()
  }
  return (
    <Sheet titulo={novo ? (f.paiId ? 'Novo subprojeto' : 'Novo projeto') : 'Editar projeto'} onFechar={onFechar}>
      <div className="field"><label htmlFor="fp-n">Nome</label><input type="text" id="fp-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus /></div>
      <div className="field"><label>Área da vida</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={f.area === k} onClick={() => set('area', k)}><i className="dot" />{l}</button>)}</div></div>
      <div className="field"><label>Cor do projeto</label><SeletorCor valor={f.cor} onChange={(v) => set('cor', v)} /><span className="sub">Usada nas tarefas e nos blocos ligados a este projeto.</span></div>
      <div className="field"><label>Situação</label><div className="chips">{[['ideia', 'Ideia'], ['ativo', 'Ativo'], ['pausado', 'Pausado'], ['concluido', 'Concluído']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={f.estado === k} onClick={() => set('estado', k)}>{l}</button>)}</div></div>
      <div className="field"><label htmlFor="fp-m">Meta ligada</label><select id="fp-m" value={f.metaId} onChange={(e) => set('metaId', e.target.value)}><option value="">Nenhuma</option>{metas.map((m) => <option key={m.id} value={m.id}>{m.ano} · {m.nome}</option>)}</select></div>
      <div className="field"><label htmlFor="fp-pai">É parte de outro projeto?</label><select id="fp-pai" value={f.paiId} onChange={(e) => set('paiId', e.target.value)}><option value="">Não, é um projeto principal</option>{pais.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
      <div className="field"><label htmlFor="fp-r">Resultado esperado</label><textarea id="fp-r" value={f.resultado} onChange={(e) => set('resultado', e.target.value)} placeholder="O que existe quando o projeto termina?" /></div>
      <div className="field"><label htmlFor="fp-p">Está pronto quando…</label><textarea id="fp-p" value={f.pronto} onChange={(e) => set('pronto', e.target.value)} placeholder="Critério claro de conclusão" /></div>
      <div className="field"><label htmlFor="fp-z">Prazo</label><input type="date" id="fp-z" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></div>
      <div className="field"><label>Foto</label><div className="inline">{f.foto && <Img src={f.foto} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} />}<FotoBotao onFoto={(u) => set('foto', u)} rotulo={f.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>{novo ? 'Criar' : 'Salvar'}</button></div>
    </Sheet>
  )
}

function DetalheProjeto({ id, onFechar, onEditar, onAbrir }) {
  const { um, lista, mudar, remover, criar, toast } = useStore()
  const [nova, setNova] = useState(false)
  const [editando, setEditando] = useState(null)
  const [pausar, setPausar] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [conf, setConf] = useState(false)
  const [concluir, setConcluir] = useState(false)
  const [marco, setMarco] = useState({ titulo: '', data: '' })
  const [verFeitas, setVerFeitas] = useState(false)
  const p = um('projeto', id)
  if (!p) return null
  const tarefas = lista('tarefa').filter((t) => t.projetoId === id)
  const abertas = tarefas.filter((t) => t.recorrencia || !t.feita)
  const feitas = tarefas.filter((t) => !t.recorrencia && t.feita)
  const subs = lista('projeto').filter((s) => s.paiId === id)
  const marcos = lista('marco').filter((m) => m.projetoId === id).sort((a, b) => (a.data < b.data ? -1 : 1))
  const meta = p.metaId ? um('meta', p.metaId) : null
  const pr = progressoProjeto(lista('tarefa'), id)

  if (concluir) return <Confirmar texto={`Marcar “${p.nome}” como concluído? Ele sai dos ativos e vai para Concluídos (dá para reativar depois).`} sim="Concluir" onSim={() => { mudar('projeto', id, { estado: 'concluido', concluidoEm: hoje() }); setConcluir(false); toast('Projeto concluído. Parabéns!') }} onNao={() => setConcluir(false)} />
  if (conf) return <Confirmar texto={`Excluir o projeto “${p.nome}”? As tarefas dele continuam, mas ficam sem projeto.`} onSim={() => { remover('projeto', id); onFechar() }} onNao={() => setConf(false)} />
  if (pausar) return (
    <Sheet titulo="Pausar projeto" onFechar={() => setPausar(false)}>
      <div className="field"><label htmlFor="pm">Por que pausar agora?</label><input type="text" id="pm" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: retomar depois da mudança" autoFocus /></div>
      <div className="navrow"><button className="btn" onClick={() => setPausar(false)}>Voltar</button><button className="btn pri" onClick={() => { mudar('projeto', id, { estado: 'pausado', motivo: motivo.trim() }); setPausar(false); toast('Projeto pausado') }}>Pausar</button></div>
    </Sheet>
  )
  return (
    <Sheet titulo={p.nome} onFechar={onFechar} largo>
      <div className={`a-${p.area}`} style={corVars(p.cor)}>
        <div className={'cover' + (p.foto ? '' : ' sem-foto')}>{p.foto && <Img src={p.foto} />}
          <span style={{ position: 'absolute', right: 10, bottom: 10 }}>{p.foto ? <FotoBotao icone rotulo="Trocar foto do projeto" onFoto={(u) => mudar('projeto', id, { foto: u })} /> : <FotoBotao rotulo="Adicionar foto" onFoto={(u) => mudar('projeto', id, { foto: u })} />}</span></div>
        <div style={{ margin: '0 0 10px' }}><SeletorCor valor={p.cor || ''} onChange={(v) => mudar('projeto', id, { cor: v })} /></div>
        <div className="row-actions"><Tag a={p.area} /><span className="small muted">{{ ativo: 'Ativo', ideia: 'Ideia', pausado: 'Pausado', concluido: 'Concluído' }[p.estado]}</span></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '12px 0' }} className="small muted"><Bar v={pr || 0} a={p.area} /><span className="num">{pr == null ? 'sem tarefas' : pr + '%'}</span>{p.prazo && <span className="num">até {curto(p.prazo)}</span>}</div>
        <div className="kv">
          {meta && <div><span>Meta ligada</span>{meta.ano} · {meta.nome}</div>}
          <div><span>Resultado esperado</span>{p.resultado || <i className="muted">A definir</i>}</div>
          <div><span>Está pronto quando</span>{p.pronto || <i className="muted">A definir</i>}</div>
          {p.motivo && p.estado === 'pausado' && <div><span>Pausado porque</span>{p.motivo}</div>}
        </div>
        <h2 style={{ marginTop: 6 }}>Tarefas <span className="aux">{abertas.length} abertas</span></h2>
        {abertas.length ? <ul className="tasks">{abertas.map((t) => <TaskRow key={t.id} t={t} data={t.data || hoje()} mostrarAtraso onAbrir={setEditando} />)}</ul> : <p className="small muted">Nenhuma tarefa aberta.</p>}
        <div className="row-actions" style={{ marginTop: 8 }}>
          <button className="btn sm" onClick={() => setNova(true)}><Ico n="plus" /> Tarefa</button>
          {feitas.length > 0 && <button className="btn sm" onClick={() => setVerFeitas(!verFeitas)}>{verFeitas ? 'Esconder' : 'Ver'} concluídas ({feitas.length})</button>}
        </div>
        {verFeitas && <ul className="tasks">{feitas.map((t) => <TaskRow key={t.id} t={t} data={t.data || hoje()} onAbrir={setEditando} />)}</ul>}
        {!p.paiId && <>
          <h2>Subprojetos</h2>
          {subs.map((s) => { const v = progressoProjeto(lista('tarefa'), s.id); return <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 64px', gap: 10, alignItems: 'center', padding: '6px 0' }}><button className="tlink" onClick={() => onAbrir(s.id)}>{s.nome}</button><Bar v={v || 0} a={s.area} /><span className="small muted num">{v == null ? '—' : v + '%'}</span></div> })}
          <button className="btn sm" onClick={() => onEditar({ paiId: id, area: p.area })}><Ico n="plus" /> Subprojeto</button>
        </>}
        <h2>Marcos</h2>
        {marcos.map((m) => <div key={m.id} className={`ms a-${p.area}`}><span className="ic"><Ico n="flag" /></span><div className="t">{m.titulo}</div><span className="dt">{curto(m.data)}</span><button className="iconbtn" onClick={() => remover('marco', m.id)} aria-label="Remover marco"><Ico n="trash" s={15} /></button></div>)}
        <form className="inline" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!marco.titulo.trim() || !marco.data) { toast('Preencha o marco e a data.'); return } criar('marco', { ...marco, titulo: marco.titulo.trim(), projetoId: id, area: p.area }); setMarco({ titulo: '', data: '' }) }}>
          <input type="text" value={marco.titulo} onChange={(e) => setMarco({ ...marco, titulo: e.target.value })} placeholder="Novo marco" aria-label="Novo marco" style={{ flex: '1 1 160px' }} />
          <input type="date" value={marco.data} onChange={(e) => setMarco({ ...marco, data: e.target.value })} aria-label="Data do marco" style={{ width: 160 }} />
          <button className="btn sm" type="submit">Adicionar</button>
        </form>
        <div className="navrow" style={{ flexWrap: 'wrap' }}>
          <div className="row-actions">
            <button className="btn" onClick={() => { onFechar(); onEditar(p) }}><Ico n="pen" /> Editar</button>
            <button className="btn danger" onClick={() => setConf(true)} aria-label="Excluir projeto"><Ico n="trash" /></button>
          </div>
          <div className="row-actions">
            {p.estado === 'ativo' && <button className="btn" onClick={() => setPausar(true)}>Pausar</button>}
            {p.estado !== 'ativo' && <button className={p.estado === 'concluido' ? 'btn pri' : 'btn'} onClick={() => { mudar('projeto', id, { estado: 'ativo', motivo: '', concluidoEm: '' }); toast('Projeto ativo de novo') }}>{p.estado === 'concluido' ? 'Reativar' : 'Ativar'}</button>}
            {p.estado !== 'concluido' && <button className="btn pri" onClick={() => setConcluir(true)}>Concluir</button>}
          </div>
        </div>
      </div>
      {nova && <NovaTarefa onFechar={() => setNova(false)} padrao={{ projetoId: id, quando: 'semana' }} />}
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
    </Sheet>
  )
}
