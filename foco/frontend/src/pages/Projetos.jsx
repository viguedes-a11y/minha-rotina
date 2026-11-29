import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, arvoreProjetos, curto, fmtMin, hoje, horasProjeto, idsDoProjeto, porOrdem, progressoProjeto } from '../util'
import { Bar, Confirmar, EditarTarefa, FotoBotao, Head, Ico, Img, NovaTarefa, Sheet, Tag, TaskRow, SeletorCor, corVars, CORES } from '../ui'

export default function Projetos({ onMapa }) {
  const { lista, lote, mudar } = useStore()
  const [aberto, setAberto] = useState(null)
  const [form, setForm] = useState(null)
  const todos = lista('projeto')
  const tarefas = lista('tarefa')
  const sessoes = lista('sessao')
  const ativos = todos.filter((p) => p.estado === 'ativo' && !p.paiId).sort(porOrdem)
  const grupos = [['ideia', 'Ideias'], ['pausado', 'Pausados'], ['concluido', 'Concluídos']]

  const [organizar, setOrganizar] = useState(false)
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
      <div className="especiais">
        <a className="especial" href="#refeicoes">
          <Img src="/fotos/salada.jpg" />
          <div className="t"><span className="eyebrow">Dia a dia</span><b>Refeições</b><span className="small muted">Receitas e lista de compras</span></div>
          <Ico n="right" />
        </a>
        <a className="especial" href="#recados">
          <Img src="/fotos/caneta.jpg" />
          <div className="t"><span className="eyebrow">Dia a dia</span><b>Recados</b><span className="small muted">Ligar, agendar, comprar, pagar</span></div>
          <Ico n="right" />
        </a>
        <a className="especial" href="#listas">
          <Img src="/fotos/vasos.jpg" />
          <div className="t"><span className="eyebrow">Dia a dia</span><b>Listas</b><span className="small muted">O que sempre precisa repor</span></div>
          <Ico n="right" />
        </a>
        <a className="especial" href="#insights">
          <Img src="/fotos/vela.jpg" />
          <div className="t"><span className="eyebrow">Dia a dia</span><b>Insights</b><span className="small muted">Aprendizados para virar tarefa ou projeto</span></div>
          <Ico n="right" />
        </a>
        <a className="especial" href="#casa">
          <Img src="/fotos/casa.jpg" />
          <div className="t"><span className="eyebrow">Dia a dia</span><b>Melhorias casa</b><span className="small muted">Cuidados, reformas e organização</span></div>
          <Ico n="right" />
        </a>
      </div>
      <h2>Ativos <span className="aux">ordem de prioridade {organizar
        ? <button className="tlink" style={{ textDecoration: 'underline', marginLeft: 6 }} onClick={() => setOrganizar(false)}>Pronto</button>
        : <button className="iconbtn lapis-sec" style={{ marginLeft: 4, verticalAlign: 'middle' }} onClick={() => setOrganizar(true)} aria-label="Organizar a ordem dos projetos" title="Organizar a ordem"><Ico n="pen" s={13} /></button>}</span></h2>
      <div className="plist">
        {ativos.map((p, i) => {
          const pr = progressoProjeto(tarefas, p.id)
          const subs = todos.filter((s) => s.paiId === p.id)
          return (
            <div key={p.id} className={`pcard a-${p.area} clicavel`} style={corVars(p.cor)} onClick={(e) => { if (!e.target.closest('button,label,input,a')) location.hash = 'p-' + p.id }}>
              <div className="pthumb">{p.foto ? <Img src={p.foto} /> : <div className="vazio-f" />}<span className="pt-lapis"><FotoBotao icone rotulo="Trocar foto do projeto" onFoto={(u) => mudar('projeto', p.id, { foto: u })} /></span></div>
              <div className="pm">
                <span className="small muted">{i + 1}º · <Tag a={p.area} />{subs.length > 0 && ` · ${subs.length} subprojeto${subs.length > 1 ? 's' : ''}`}</span>
                <a className="pn" href={'#p-' + p.id} style={{ textDecoration: 'none', color: 'inherit' }}>{p.nome}</a>
                <div className="row"><Bar v={pr || 0} a={p.area} /><span className="num">{pr == null ? 'sem tarefas' : pr + '%'}</span>{horasProjeto(sessoes, todos, p.id) > 0 && <span className="num">{fmtMin(horasProjeto(sessoes, todos, p.id))}</span>}{p.prazo && <span className="num">até {curto(p.prazo)}</span>}</div>
              </div>
              {organizar && <div className="ord">
                <button className="iconbtn" onClick={() => ordem(i, -1)} disabled={i === 0} style={i === 0 ? { opacity: 0.25 } : undefined} aria-label="Subir prioridade"><Ico n="up" /></button>
                <button className="iconbtn" onClick={() => ordem(i, 1)} disabled={i === ativos.length - 1} style={i === ativos.length - 1 ? { opacity: 0.25 } : undefined} aria-label="Descer prioridade"><Ico n="down" /></button>
              </div>}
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
                {ps.map((p) => <li key={p.id} className={`a-${p.area}`}><Tag a={p.area} /><a className="tlink" href={'#p-' + p.id} style={{ color: 'inherit' }}>{p.nome}</a>{p.motivo && <span className="small muted">· {p.motivo}</span>}</li>)}
                {!ps.length && <li className="small muted">Nada aqui.</li>}
                {estado === 'ideia' && <li><button className="btn sm" onClick={() => setForm({ estado: 'ideia' })}><Ico n="plus" /> Nova ideia</button></li>}
              </ul>
            </details>
          )
        })}
      </div>
      {form && <FormProjeto p={form} onFechar={() => setForm(null)} />}
    </>
  )
}

export function FormProjeto({ p, onFechar }) {
  const { criar, mudar, lote, lista } = useStore()
  const novo = !p.id
  const todos = lista('projeto')
  const raiz = (id) => { let x = todos.find((y) => y.id === id); let n = 0; while (x && x.paiId && n++ < 10) x = todos.find((y) => y.id === x.paiId) || x; return x }
  const [f, setF] = useState(() => ({ cor: p.cor || (p.id ? '' : (CORES.find((c) => !lista('projeto').some((x) => x.cor === c)) || CORES[0])), nome: p.nome || '', area: p.area || 'trab', estado: p.estado || 'ativo', metaId: p.metaId || '', resultado: p.resultado || '', pronto: p.pronto || '', prazo: p.prazo || '', foto: p.foto || '', paiId: p.paiId || '' }))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const metas = lista('meta').sort((a, b) => (a.ano + (a.ordem ?? 0) < b.ano + (b.ordem ?? 0) ? -1 : 1))
  // Pode ser parte de qualquer projeto ou subprojeto, menos dele mesmo e dos que estão dentro dele.
  const dentro = p.id ? idsDoProjeto(todos, p.id) : new Set()
  const pais = arvoreProjetos(todos, (x) => x.estado !== 'concluido').filter(({ p: x }) => !dentro.has(x.id))
  function salvar() {
    if (!f.nome.trim()) return
    const dados = { ...f, nome: f.nome.trim() }
    // Subprojeto usa a cor do projeto principal.
    if (dados.paiId) { const r = raiz(dados.paiId); if (r && r.cor) dados.cor = r.cor }
    if (novo) { criar('projeto', { ...dados, ordem: lista('projeto').length, criadoEm: new Date().toISOString() }); onFechar(); return }
    const ops = [{ op: 'mudar', tipo: 'projeto', id: p.id, dados }]
    // Projeto principal mudou de cor: os subprojetos acompanham.
    if (!dados.paiId && dados.cor !== p.cor) {
      const ids = idsDoProjeto(todos, p.id)
      for (const x of todos) if (x.id !== p.id && ids.has(x.id)) ops.push({ op: 'mudar', tipo: 'projeto', id: x.id, dados: { cor: dados.cor } })
    }
    lote(ops)
    onFechar()
  }
  return (
    <Sheet titulo={novo ? (f.paiId ? 'Novo subprojeto' : 'Novo projeto') : 'Editar projeto'} onFechar={onFechar}>
      <div className="field"><label htmlFor="fp-n">Nome</label><input type="text" id="fp-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus /></div>
      <div className="field"><label>Área da vida</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={f.area === k} onClick={() => set('area', k)}><i className="dot" />{l}</button>)}</div></div>
      {f.paiId ? (
        <div className="field"><label>Cor</label><span className="small muted" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <i style={{ width: 14, height: 14, borderRadius: '50%', background: (raiz(f.paiId) || {}).cor || 'var(--neutro)', display: 'inline-block' }} />
          {raiz(f.paiId) ? `A mesma de ${raiz(f.paiId).nome}.` : 'A mesma do projeto principal.'}</span></div>
      ) : <div className="field"><label>Cor do projeto</label><SeletorCor valor={f.cor} onChange={(v) => set('cor', v)} /><span className="sub">Usada nas tarefas e nos blocos ligados a este projeto e aos subprojetos dele.</span></div>}
      <div className="field"><label>Situação</label><div className="chips">{[['ideia', 'Ideia'], ['ativo', 'Ativo'], ['pausado', 'Pausado'], ['concluido', 'Concluído']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={f.estado === k} onClick={() => set('estado', k)}>{l}</button>)}</div></div>
      <div className="field"><label htmlFor="fp-m">Meta ligada</label><select id="fp-m" value={f.metaId} onChange={(e) => set('metaId', e.target.value)}><option value="">Nenhuma</option>{metas.map((m) => <option key={m.id} value={m.id}>{m.ano} · {m.nome}</option>)}</select></div>
      <div className="field"><label htmlFor="fp-pai">É parte de outro projeto?</label><select id="fp-pai" value={f.paiId} onChange={(e) => set('paiId', e.target.value)}><option value="">Não, é um projeto principal</option>{pais.map(({ p: x, nivel }) => <option key={x.id} value={x.id}>{'\u00a0\u00a0\u00a0'.repeat(nivel)}{nivel ? '↳ ' : ''}{x.nome}</option>)}</select></div>
      <div className="field"><label htmlFor="fp-r">Resultado esperado</label><textarea id="fp-r" value={f.resultado} onChange={(e) => set('resultado', e.target.value)} placeholder="O que existe quando o projeto termina?" /></div>
      <div className="field"><label htmlFor="fp-p">Está pronto quando…</label><textarea id="fp-p" value={f.pronto} onChange={(e) => set('pronto', e.target.value)} placeholder="Critério claro de conclusão" /></div>
      <div className="field"><label htmlFor="fp-z">Prazo</label><input type="date" id="fp-z" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></div>
      <div className="field"><label>Foto</label><div className="inline">{f.foto && <Img src={f.foto} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} />}<FotoBotao onFoto={(u) => set('foto', u)} rotulo={f.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>{novo ? 'Criar' : 'Salvar'}</button></div>
    </Sheet>
  )
}
