// Página de um projeto: para ver. A edição fica no botão “Editar”.
import { useState } from 'react'
import { HabitosDoProjeto } from './Habitos'
import { useStore } from '../store'
import { AREAS, addD, caminhoProjeto, curto, fmtMin, hoje, horasProjeto, idsDoProjeto, porOrdem, porPrio, progressoProjeto, segunda, tarefaNoProjeto } from '../util'
import { Bar, Confirmar, EditarTarefa, Estimativa, FotoBotao, Ico, Img, NovaTarefa, Sheet, TaskRow, corVars } from '../ui'
import { BotaoFocar } from '../foco'
import { ContasDoProjeto } from '../contas'
import { FormProjeto } from './Projetos'

const ESTADOS = { ativo: 'Ativo', ideia: 'Ideia', pausado: 'Pausado', concluido: 'Concluído' }

export default function Projeto({ id, ir }) {
  const { um, lista, mudar, remover, criar, lote, toast } = useStore()
  const [form, setForm] = useState(null)
  const [nova, setNova] = useState(false)
  const [editando, setEditando] = useState(null)
  const [verFeitas, setVerFeitas] = useState(false)
  const [conf, setConf] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [marco, setMarco] = useState(null)
  const [registrar, setRegistrar] = useState(false)
  const [capa, setCapa] = useState(false)
  const [orgSubs, setOrgSubs] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const p = um('projeto', id)
  if (!p) {
    return <div className="vazio" style={{ marginTop: 30 }}>Projeto não encontrado.<a className="btn sm" href="#projetos">Voltar aos projetos</a></div>
  }
  const todas = lista('tarefa').filter((t) => tarefaNoProjeto(t, id))
  const abertas = todas.filter((t) => !t.conta && (t.recorrencia || !t.feita)).sort((a, b) => porPrio(a, b) || ((a.data || '9999') < (b.data || '9999') ? -1 : 1))
  const feitas = todas.filter((t) => !t.recorrencia && t.feita)
  const subs = lista('projeto').filter((s) => s.paiId === id).sort(porOrdem)
  // Todos os níveis abaixo deste projeto, em árvore (nível 1 = subprojeto direto).
  const arvore = (() => { const out = []; const desce = (pid, nivel) => { for (const x of lista('projeto').filter((y) => y.paiId === pid).sort(porOrdem)) { if (out.length > 200) return; out.push({ s: x, nivel }); desce(x.id, nivel + 1) } }; desce(id, 1); return out })()
  const pai = p.paiId ? um('projeto', p.paiId) : null
  const caminho = caminhoProjeto(lista('projeto'), id)
  // Sobe ou desce entre os irmãos (mesmo projeto de cima).
  const irmaos = (x) => lista('projeto').filter((y) => y.paiId === x.paiId).sort(porOrdem)
  const moverSub = (x, k) => { const sib = irmaos(x); const i = sib.findIndex((y) => y.id === x.id); const j = i + k; if (j < 0 || j >= sib.length) return; const nova = [...sib];[nova[i], nova[j]] = [nova[j], nova[i]]; lote(nova.map((y, n) => ({ op: 'mudar', tipo: 'projeto', id: y.id, dados: { ordem: n } }))) }
  const marcos = lista('marco').filter((m) => m.projetoId === id).sort((a, b) => (a.data < b.data ? -1 : 1))
  const meta = p.metaId ? um('meta', p.metaId) : null
  const pr = progressoProjeto(lista('tarefa'), id)
  const projetos = lista('projeto')
  const sessoes = lista('sessao')
  const ids = idsDoProjeto(projetos, id)
  const minhas = sessoes.filter((x) => ids.has(x.projetoId)).sort((a, b) => ((a.data || '') + (a.criadoEm || '') < (b.data || '') + (b.criadoEm || '') ? 1 : -1))
  const gasto = horasProjeto(sessoes, projetos, id)
  const semana = horasProjeto(sessoes, projetos, id, segunda(hoje()))
  const mes = horasProjeto(sessoes, projetos, id, hoje().slice(0, 8) + '01')
  const estimado = abertas.reduce((n, t) => n + (+t.estimativa || 0), 0)

  return (
    <div className={`projeto-pg a-${p.area}`} style={corVars(p.cor)}>
      <div className="toolbar" style={{ marginTop: 0 }}>
        <a className="btn sm" href={pai ? '#p-' + pai.id : '#projetos'}><Ico n="left" /> {pai ? pai.nome : 'Projetos'}</a>
      </div>
      {caminho.length > 2 && <nav className="trilha small" aria-label="Caminho">{caminho.slice(0, -1).map((x) => <a key={x.id} href={'#p-' + x.id}>{x.nome}</a>)}<span>{p.nome}</span></nav>}

      <div className="hero proj-hero">
        {p.foto ? <Img src={p.foto} /> : <div className="proj-hero-vazio" />}
        <div className="ht">
          <div className="eyebrow">{AREAS[p.area] || ''} · {ESTADOS[p.estado]}</div>
          <h1>{p.nome}</h1>
        </div>
        <span style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }}><button className="swap mini" onClick={() => setCapa(true)} aria-label="Editar nome, foto e resultado" title="Editar nome, foto e resultado"><Ico n="pen" s={12} /></button></span>
      </div>

      {(p.resultado || p.pronto || meta) && <div className="proj-sub">
        {p.resultado && <p><span className="eyebrow">Resultado</span> {p.resultado}</p>}
        {p.pronto && <p><span className="eyebrow">Pronto quando</span> {p.pronto}</p>}
        {meta && <p className="small muted" style={{ fontFamily: 'var(--sans)' }}>Meta {meta.ano} · {meta.nome}</p>}
      </div>}

      <div className="proj-nums">
        <div><span>progresso</span><b className="num">{pr == null ? '—' : pr + '%'}</b></div>
        <div><span>tarefas</span><b className="num">{abertas.length}{feitas.length ? <i> · {feitas.length} feitas</i> : null}</b></div>
        <div><span>trabalhado</span><b className="num">{fmtMin(gasto) || '0h'}{estimado ? <i> · faltam ~{fmtMin(estimado)}</i> : null}</b></div>
        <div><span>prazo</span><b className="num">{p.prazo ? curto(p.prazo) : '—'}</b></div>
        <Bar v={pr || 0} a={p.area} />
      </div>

      {(p.contas || /financ/i.test(p.nome || '') || lista('tarefa').some((t) => t.conta && t.projetoId === id)) && <ContasDoProjeto p={p} />}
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

      {<>
        <h2>Subprojetos <span className="aux">
          {arvore.length > 1 && (orgSubs ? <button className="tlink" style={{ textDecoration: 'underline', marginRight: 10 }} onClick={() => setOrgSubs(false)}>Pronto</button>
            : <button className="iconbtn lapis-sec" style={{ marginRight: 6, verticalAlign: 'middle' }} onClick={() => setOrgSubs(true)} aria-label="Organizar a ordem dos subprojetos" title="Organizar a ordem"><Ico n="pen" s={13} /></button>)}
          <button className="tlink" style={{ textDecoration: 'underline' }} onClick={() => setForm({ paiId: id, area: p.area, cor: p.cor })}>+ subprojeto</button></span></h2>
        {arvore.length ? <div className="plist">{arvore.map(({ s, nivel }) => { const sib = irmaos(s); const i = sib.findIndex((y) => y.id === s.id); const v = progressoProjeto(lista('tarefa'), s.id); return (
          <a key={s.id} className={`pcard a-${s.area}${nivel > 1 ? ' sub-n' : ''}`} style={{ textDecoration: 'none', color: 'inherit', ...corVars(s.cor || p.cor), marginLeft: (nivel - 1) * 22 }} href={'#p-' + s.id}>
            {s.foto ? <Img src={s.foto} /> : <div style={{ width: 64, height: 64, borderRadius: 14, background: 'var(--t)' }} />}
            <div className="pm"><span className="pn">{s.nome}</span><div className="row"><Bar v={v || 0} a={s.area} /><span className="num">{v == null ? '—' : v + '%'}</span></div></div>
            {orgSubs ? <div className="ord" onClick={(e) => e.preventDefault()}>
              <button className="iconbtn" onClick={(e) => { e.preventDefault(); moverSub(s, -1) }} disabled={i === 0} style={i === 0 ? { opacity: 0.25 } : undefined} aria-label={'Subir ' + s.nome}><Ico n="up" /></button>
              <button className="iconbtn" onClick={(e) => { e.preventDefault(); moverSub(s, 1) }} disabled={i === sib.length - 1} style={i === sib.length - 1 ? { opacity: 0.25 } : undefined} aria-label={'Descer ' + s.nome}><Ico n="down" /></button>
            </div> : <span />}
          </a>) })}</div> : <p className="small muted">{p.paiId ? 'Detalhe esta parte em partes menores, se ajudar.' : 'Divida o projeto em partes menores, se ajudar.'}</p>}
      </>}
      <HabitosDoProjeto projetoId={id} />
      <h2>Marcos <button className="aux tlink" style={{ textDecoration: 'underline' }} onClick={() => setMarco({ titulo: '', data: '' })}>+ marco</button></h2>
      {marcos.length ? (
        <div className="linha-marcos">{marcos.map((m) => (
          <div key={m.id} className={'marco' + (m.data < hoje() ? ' passado' : '')}>
            <span className="m-ponto" /><span className="m-data num">{curto(m.data)}</span><span className="m-t">{m.titulo}</span>
            <button className="iconbtn" onClick={() => remover('marco', m.id)} aria-label="Remover marco"><Ico n="trash" s={14} /></button>
          </div>))}
        </div>
      ) : <p className="small muted">Marcos são as datas importantes do projeto, como “página no ar” ou “contrato assinado”.</p>}


      <h2>Horas trabalhadas <button className="aux tlink" style={{ textDecoration: 'underline' }} onClick={() => setRegistrar(true)}>+ registrar horas</button></h2>
      <div className="card horas">
        <div className="horas-tot">
          <div><span className="eyebrow">Total</span><b className="num">{fmtMin(gasto) || '0h'}</b></div>
          <div><span className="eyebrow">Esta semana</span><b className="num">{fmtMin(semana) || '0h'}</b></div>
          <div><span className="eyebrow">Este mês</span><b className="num">{fmtMin(mes) || '0h'}</b></div>
        </div>
        {subs.length > 0 && (
          <ul className="tsem-lista">{[p, ...subs].map((x) => { const m = x.id === id ? sessoes.filter((s) => s.projetoId === id).reduce((n, s) => n + (+s.min || 0), 0) : horasProjeto(sessoes, projetos, x.id); return (
            <li key={x.id} style={corVars(x.cor || p.cor)}><i className="dot" /><span className="n">{x.id === id ? 'Direto no projeto' : x.nome}</span><b className="num">{fmtMin(m) || '0h'}</b></li>) })}</ul>
        )}
        {minhas.length > 0 ? (
          <ul className="sessoes">{(verTodas ? minhas : minhas.slice(0, 6)).map((x) => {
            const t = x.tarefaId ? lista('tarefa').find((y) => y.id === x.tarefaId) : null
            const sp = x.projetoId !== id ? projetos.find((y) => y.id === x.projetoId) : null
            return (
              <li key={x.id}><span className="s-data num">{curto(x.data)}</span>
                <span className="s-t">{t ? t.titulo : x.nota || (x.origem === 'foco' ? 'Modo foco' : 'Trabalho')}{sp && <span className="small muted"> · {sp.nome}</span>}{t && x.nota && <span className="small muted"> · {x.nota}</span>}</span>
                <b className="num">{fmtMin(x.min)}</b>
                <button className="iconbtn" onClick={() => remover('sessao', x.id)} aria-label="Apagar registro"><Ico n="trash" s={13} /></button></li>)
          })}</ul>
        ) : <p className="small muted" style={{ margin: '8px 0 0' }}>As horas entram sozinhas quando você usa o ▶ (modo foco) numa tarefa deste projeto. Trabalhou sem o cronômetro? Toque em “registrar horas”.</p>}
        {minhas.length > 6 && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setVerTodas(!verTodas)}>{verTodas ? 'Ver menos' : `Ver todos os ${minhas.length} registros`}</button>}
      </div>


      <div className="proj-acoes">
        <button className="btn" onClick={() => setForm(p)}><Ico n="pen" /> Editar</button>
        {p.estado === 'ativo' && <button className="btn" onClick={() => setConf('pausar')}>Pausar</button>}
        {p.estado !== 'ativo' && <button className="btn pri" onClick={() => { mudar('projeto', id, { estado: 'ativo', motivo: '', concluidoEm: '' }); toast('Projeto ativo') }}>{p.estado === 'concluido' ? 'Reativar' : 'Ativar'}</button>}
        {p.estado !== 'concluido' && <button className="btn pri" onClick={() => setConf('concluir')}>Concluir</button>}
        <button className="btn danger" onClick={() => setConf('excluir')} aria-label="Excluir projeto"><Ico n="trash" /></button>
      </div>

      {form && <FormProjeto p={form} onFechar={() => setForm(null)} />}
      {capa && <EditarCapa p={p} onFechar={() => setCapa(false)} />}
      {nova && <NovaTarefa onFechar={() => setNova(false)} padrao={{ projetoId: id, projetoFixo: true, quando: 'planejar' }} />}
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
      {conf === 'concluir' && <Confirmar texto={`Marcar “${p.nome}” como concluído? Ele vai para Concluídos (dá para reativar depois).`} sim="Concluir" onSim={() => { mudar('projeto', id, { estado: 'concluido', concluidoEm: hoje() }); setConf(null); toast('Projeto concluído. Parabéns!') }} onNao={() => setConf(null)} />}
      {conf === 'excluir' && <Confirmar texto={`Excluir o projeto “${p.nome}”? As tarefas dele continuam, mas ficam sem projeto.`} onSim={() => { remover('projeto', id); setConf(null); ir('projetos') }} onNao={() => setConf(null)} />}
      {conf === 'pausar' && (
        <Sheet titulo="Pausar projeto" onFechar={() => setConf(null)}>
          <div className="field"><label htmlFor="pm">Por que pausar agora?</label><input type="text" id="pm" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: retomar depois da mudança" autoFocus /></div>
          <div className="navrow"><button className="btn" onClick={() => setConf(null)}>Voltar</button><button className="btn pri" onClick={() => { mudar('projeto', id, { estado: 'pausado', motivo: motivo.trim() }); setConf(null); toast('Projeto pausado') }}>Pausar</button></div>
        </Sheet>
      )}
      {registrar && <RegistrarHoras p={p} subs={arvore.map(({ s: x, nivel }) => ({ ...x, nome: '\u00a0\u00a0\u00a0'.repeat(nivel - 1) + (nivel > 1 ? '↳ ' : '') + x.nome }))} tarefas={lista('tarefa')} onFechar={() => setRegistrar(false)} />}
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

function RegistrarHoras({ p, subs, tarefas, onFechar }) {
  const { criar, toast } = useStore()
  const [data, setData] = useState(hoje())
  const [min, setMin] = useState(60)
  const [alvo, setAlvo] = useState(p.id)
  const [tarefaId, setTarefaId] = useState('')
  const [nota, setNota] = useState('')
  const doAlvo = tarefas.filter((t) => tarefaNoProjeto(t, alvo))
  function salvar() {
    if (!(+min > 0)) { toast('Escolha quanto tempo você trabalhou.'); return }
    criar('sessao', { projetoId: alvo, tarefaId, data, min: +min, nota: nota.trim(), origem: 'manual', criadoEm: new Date().toISOString() })
    toast(fmtMin(+min) + ' registradas')
    onFechar()
  }
  return (
    <Sheet titulo="Registrar horas" onFechar={onFechar}>
      <div className="field"><label>Quanto tempo?</label><Estimativa valor={min} onChange={setMin} /></div>
      <div className="field"><label htmlFor="rh-d">Quando</label>
        <div className="inline"><input type="date" id="rh-d" value={data} onChange={(e) => setData(e.target.value)} style={{ maxWidth: 190 }} />
          <button type="button" className="btn sm" onClick={() => setData(hoje())}>Hoje</button><button type="button" className="btn sm" onClick={() => setData(addD(hoje(), -1))}>Ontem</button></div></div>
      {subs.length > 0 && <div className="field"><label htmlFor="rh-p">Em qual parte?</label>
        <select id="rh-p" value={alvo} onChange={(e) => { setAlvo(e.target.value); setTarefaId('') }}><option value={p.id}>{p.nome} (geral)</option>{subs.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></div>}
      {doAlvo.length > 0 && <div className="field"><label htmlFor="rh-t">Em qual tarefa? <span className="small muted" style={{ fontWeight: 400 }}>(opcional)</span></label>
        <select id="rh-t" value={tarefaId} onChange={(e) => setTarefaId(e.target.value)}><option value="">Nenhuma em especial</option>{doAlvo.map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}</select></div>}
      <div className="field"><label htmlFor="rh-n">O que você fez? <span className="small muted" style={{ fontWeight: 400 }}>(opcional)</span></label><input type="text" id="rh-n" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ex.: gravei a aula 3" /></div>
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>Registrar</button></div>
    </Sheet>
  )
}

/** Lápis da capa: nome, foto, resultado esperado e quando está pronto. */
function EditarCapa({ p, onFechar }) {
  const { mudar } = useStore()
  const [f, setF] = useState({ nome: p.nome || '', foto: p.foto || '', resultado: p.resultado || '', pronto: p.pronto || '' })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  function salvar() {
    mudar('projeto', p.id, { ...f, nome: f.nome.trim() || p.nome, resultado: f.resultado.trim(), pronto: f.pronto.trim() })
    onFechar()
  }
  return (
    <Sheet titulo="Capa do projeto" onFechar={onFechar}>
      <div className="field"><label htmlFor="ec-n">Nome</label><input type="text" id="ec-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} /></div>
      <div className="field"><label>Foto</label><div className="inline">{f.foto && <Img src={f.foto} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} />}<FotoBotao onFoto={(u) => set('foto', u)} rotulo={f.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="field"><label htmlFor="ec-r">Resultado esperado</label><textarea id="ec-r" value={f.resultado} onChange={(e) => set('resultado', e.target.value)} placeholder="O que existe quando o projeto termina?" /></div>
      <div className="field"><label htmlFor="ec-p">Está pronto quando…</label><textarea id="ec-p" value={f.pronto} onChange={(e) => set('pronto', e.target.value)} placeholder="Critério claro de conclusão" /></div>
      <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={salvar}>Salvar</button></div>
    </Sheet>
  )
}
