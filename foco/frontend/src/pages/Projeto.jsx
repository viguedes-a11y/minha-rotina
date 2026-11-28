// Página de um projeto: para ver. A edição fica no botão “Editar”.
import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, curto, fmtMin, hoje, progressoProjeto } from '../util'
import { Bar, Confirmar, EditarTarefa, FotoBotao, Ico, Img, NovaTarefa, Sheet, TaskRow, corVars } from '../ui'
import { BotaoFocar } from '../foco'
import { FormProjeto } from './Projetos'

const ESTADOS = { ativo: 'Ativo', ideia: 'Ideia', pausado: 'Pausado', concluido: 'Concluído' }

export default function Projeto({ id, ir }) {
  const { um, lista, mudar, remover, criar, toast } = useStore()
  const [form, setForm] = useState(null)
  const [nova, setNova] = useState(false)
  const [editando, setEditando] = useState(null)
  const [verFeitas, setVerFeitas] = useState(false)
  const [conf, setConf] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [marco, setMarco] = useState(null)
  const p = um('projeto', id)
  if (!p) {
    return <div className="vazio" style={{ marginTop: 30 }}>Projeto não encontrado.<a className="btn sm" href="#projetos">Voltar aos projetos</a></div>
  }
  const todas = lista('tarefa').filter((t) => t.projetoId === id)
  const abertas = todas.filter((t) => t.recorrencia || !t.feita).sort((a, b) => ((a.data || '9999') < (b.data || '9999') ? -1 : 1))
  const feitas = todas.filter((t) => !t.recorrencia && t.feita)
  const subs = lista('projeto').filter((s) => s.paiId === id)
  const pai = p.paiId ? um('projeto', p.paiId) : null
  const marcos = lista('marco').filter((m) => m.projetoId === id).sort((a, b) => (a.data < b.data ? -1 : 1))
  const meta = p.metaId ? um('meta', p.metaId) : null
  const pr = progressoProjeto(lista('tarefa'), id)
  const gasto = todas.reduce((n, t) => n + (+t.tempoGasto || 0), 0)
  const estimado = abertas.reduce((n, t) => n + (+t.estimativa || 0), 0)

  return (
    <div className={`projeto-pg a-${p.area}`} style={corVars(p.cor)}>
      <div className="toolbar" style={{ marginTop: 0 }}>
        <a className="btn sm" href={pai ? '#p-' + pai.id : '#projetos'}><Ico n="left" /> {pai ? pai.nome : 'Projetos'}</a>
      </div>

      <div className="hero proj-hero">
        {p.foto ? <Img src={p.foto} /> : <div className="proj-hero-vazio" />}
        <div className="ht">
          <div className="eyebrow">{AREAS[p.area] || ''} · {ESTADOS[p.estado]}</div>
          <h1>{p.nome}</h1>
        </div>
        <span style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }}><FotoBotao icone rotulo="Trocar a foto do projeto" onFoto={(u) => mudar('projeto', id, { foto: u })} /></span>
      </div>

      <div className="proj-stats">
        <div><span className="eyebrow">Progresso</span><b className="num">{pr == null ? '—' : pr + '%'}</b><Bar v={pr || 0} a={p.area} /></div>
        <div><span className="eyebrow">Tarefas</span><b className="num">{abertas.length}</b><span className="small muted">{feitas.length} feitas</span></div>
        <div><span className="eyebrow">Trabalhado</span><b className="num">{fmtMin(gasto) || '0h'}</b><span className="small muted">{estimado ? 'faltam ~' + fmtMin(estimado) : 'sem estimativa'}</span></div>
        <div><span className="eyebrow">Prazo</span><b className="num">{p.prazo ? curto(p.prazo) : '—'}</b><span className="small muted">{meta ? meta.ano + ' · ' + meta.nome : 'sem meta ligada'}</span></div>
      </div>

      <div className="grid1 cols2" style={{ marginTop: 14 }}>
        <div className="card">
          <span className="eyebrow">Resultado esperado</span>
          {p.resultado ? <p className="statement" style={{ fontSize: 20, marginTop: 6 }}>{p.resultado}</p>
            : <p className="small muted">O que existe quando este projeto termina? <button className="tlink" style={{ textDecoration: 'underline' }} onClick={() => setForm(p)}>Escrever</button></p>}
        </div>
        <div className="card">
          <span className="eyebrow">Está pronto quando</span>
          {p.pronto ? <p className="statement" style={{ fontSize: 20, marginTop: 6 }}>{p.pronto}</p>
            : <p className="small muted">Como você vai saber que acabou? <button className="tlink" style={{ textDecoration: 'underline' }} onClick={() => setForm(p)}>Escrever</button></p>}
        </div>
      </div>

      <h2>Próximas tarefas <span className="aux">{abertas.length}</span></h2>
      {abertas.length ? (
        <div className="listcard"><ul className="tasks">{abertas.map((t) => (
          <TaskRow key={t.id} t={t} data={t.data || hoje()} mostrarAtraso onAbrir={setEditando} extra={t.data === hoje() ? <BotaoFocar t={t} /> : null} />
        ))}</ul></div>
      ) : <div className="vazio">Nenhuma tarefa aberta.</div>}
      <div className="row-actions" style={{ marginTop: 10 }}>
        <button className="btn sm pri" onClick={() => setNova(true)}><Ico n="plus" /> Tarefa</button>
        {feitas.length > 0 && <button className="btn sm" onClick={() => setVerFeitas(!verFeitas)}>{verFeitas ? 'Esconder' : 'Ver'} concluídas ({feitas.length})</button>}
      </div>
      {verFeitas && <div className="listcard" style={{ marginTop: 10 }}><ul className="tasks">{feitas.map((t) => <TaskRow key={t.id} t={t} data={t.data || hoje()} onAbrir={setEditando} />)}</ul></div>}

      <h2>Marcos <button className="aux tlink" style={{ textDecoration: 'underline' }} onClick={() => setMarco({ titulo: '', data: '' })}>+ marco</button></h2>
      {marcos.length ? (
        <div className="linha-marcos">{marcos.map((m) => (
          <div key={m.id} className={'marco' + (m.data < hoje() ? ' passado' : '')}>
            <span className="m-ponto" /><span className="m-data num">{curto(m.data)}</span><span className="m-t">{m.titulo}</span>
            <button className="iconbtn" onClick={() => remover('marco', m.id)} aria-label="Remover marco"><Ico n="trash" s={14} /></button>
          </div>))}
        </div>
      ) : <p className="small muted">Marcos são as datas importantes do projeto, como “página no ar” ou “contrato assinado”.</p>}

      {!p.paiId && <>
        <h2>Subprojetos <button className="aux tlink" style={{ textDecoration: 'underline' }} onClick={() => setForm({ paiId: id, area: p.area, cor: p.cor })}>+ subprojeto</button></h2>
        {subs.length ? <div className="plist">{subs.map((s) => { const v = progressoProjeto(lista('tarefa'), s.id); return (
          <a key={s.id} className={`pcard a-${s.area}`} style={{ textDecoration: 'none', color: 'inherit', ...corVars(s.cor || p.cor) }} href={'#p-' + s.id}>
            {s.foto ? <Img src={s.foto} /> : <div style={{ width: 64, height: 64, borderRadius: 14, background: 'var(--t)' }} />}
            <div className="pm"><span className="pn">{s.nome}</span><div className="row"><Bar v={v || 0} a={s.area} /><span className="num">{v == null ? '—' : v + '%'}</span></div></div><span />
          </a>) })}</div> : <p className="small muted">Divida o projeto em partes menores, se ajudar.</p>}
      </>}

      <div className="proj-acoes">
        <button className="btn" onClick={() => setForm(p)}><Ico n="pen" /> Editar</button>
        {p.estado === 'ativo' && <button className="btn" onClick={() => setConf('pausar')}>Pausar</button>}
        {p.estado !== 'ativo' && <button className="btn pri" onClick={() => { mudar('projeto', id, { estado: 'ativo', motivo: '', concluidoEm: '' }); toast('Projeto ativo') }}>{p.estado === 'concluido' ? 'Reativar' : 'Ativar'}</button>}
        {p.estado !== 'concluido' && <button className="btn pri" onClick={() => setConf('concluir')}>Concluir</button>}
        <button className="btn danger" onClick={() => setConf('excluir')} aria-label="Excluir projeto"><Ico n="trash" /></button>
      </div>

      {form && <FormProjeto p={form} onFechar={() => setForm(null)} />}
      {nova && <NovaTarefa onFechar={() => setNova(false)} padrao={{ projetoId: id, quando: 'planejar' }} />}
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
      {conf === 'concluir' && <Confirmar texto={`Marcar “${p.nome}” como concluído? Ele vai para Concluídos (dá para reativar depois).`} sim="Concluir" onSim={() => { mudar('projeto', id, { estado: 'concluido', concluidoEm: hoje() }); setConf(null); toast('Projeto concluído. Parabéns!') }} onNao={() => setConf(null)} />}
      {conf === 'excluir' && <Confirmar texto={`Excluir o projeto “${p.nome}”? As tarefas dele continuam, mas ficam sem projeto.`} onSim={() => { remover('projeto', id); setConf(null); ir('projetos') }} onNao={() => setConf(null)} />}
      {conf === 'pausar' && (
        <Sheet titulo="Pausar projeto" onFechar={() => setConf(null)}>
          <div className="field"><label htmlFor="pm">Por que pausar agora?</label><input type="text" id="pm" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: retomar depois da mudança" autoFocus /></div>
          <div className="navrow"><button className="btn" onClick={() => setConf(null)}>Voltar</button><button className="btn pri" onClick={() => { mudar('projeto', id, { estado: 'pausado', motivo: motivo.trim() }); setConf(null); toast('Projeto pausado') }}>Pausar</button></div>
        </Sheet>
      )}
      {marco && (
        <Sheet titulo="Novo marco" onFechar={() => setMarco(null)}>
          <div className="field"><label htmlFor="mc-t">O que acontece</label><input type="text" id="mc-t" value={marco.titulo} onChange={(e) => setMarco({ ...marco, titulo: e.target.value })} placeholder="Ex.: página de vendas no ar" autoFocus /></div>
          <div className="field"><label htmlFor="mc-d">Quando</label><input type="date" id="mc-d" value={marco.data} onChange={(e) => setMarco({ ...marco, data: e.target.value })} /></div>
          <div className="navrow"><span /><button className="btn pri" onClick={() => { if (!marco.titulo.trim() || !marco.data) { toast('Preencha o marco e a data.'); return } criar('marco', { titulo: marco.titulo.trim(), data: marco.data, projetoId: id, area: p.area }); setMarco(null) }}>Salvar</button></div>
        </Sheet>
      )}
    </div>
  )
}
