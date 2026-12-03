// Dia a dia › Casa: cuidados, pequenas reformas e organização, por cômodo.
// Cada item é uma tarefa (com cômodo e tipo), então dá para planejar, focar e repetir.
import { useState } from 'react'
import { useStore } from '../store'
import { addD, fmtMin, hoje, segunda, textoRepeticao } from '../util'
import { EditarTarefa, EscolherRepeticao, Estimativa, Ico, Sheet, TaskRow } from '../ui'

// Cômodos que a usuária listou.
export const COMODOS_INICIAIS = ['Garagem', 'Hall de entrada', 'Lavanderia', 'Cozinha', 'Sala', 'Banheiro', 'Quarto casal', 'Quarto Mel', 'Banheiro casal', 'Cobertura']
export const TIPOS_CASA = [['cuidado', 'Cuidados'], ['reforma', 'Pequenas reformas'], ['organizacao', 'Organização']]
const NOME_TIPO = { cuidado: 'Cuidado', reforma: 'Reforma', organizacao: 'Organização' }

export function useComodos() {
  const { um } = useStore()
  const cfg = um('config', 'comodos')
  return cfg && Array.isArray(cfg.lista) ? cfg.lista : COMODOS_INICIAIS
}

export default function Casa() {
  const { lista, um, criar, mudar } = useStore()
  const comodos = useComodos()
  const [comodo, setComodo] = useState('Todos')
  const [tipo, setTipo] = useState('todos')
  const [novo, setNovo] = useState(null)
  const [editando, setEditando] = useState(null)
  const [verFeitos, setVerFeitos] = useState(false)
  const [gerenciar, setGerenciar] = useState(false)
  const [novoComodo, setNovoComodo] = useState('')
  const itens = lista('tarefa').filter((t) => t.comodo)
  const abertos = itens.filter((t) => t.recorrencia || !t.feita)
  const filtra = (t) => (comodo === 'Todos' || t.comodo === comodo) && (tipo === 'todos' || t.tipoCasa === tipo)
  const visiveis = abertos.filter(filtra)
  const feitos = itens.filter((t) => !t.recorrencia && t.feita).filter(filtra)
  const conta = (c) => abertos.filter((t) => t.comodo === c).length
  const salvarComodos = (l) => (um('config', 'comodos') ? mudar('config', 'comodos', { lista: l }) : criar('config', { id: 'comodos', lista: l }))
  const grupos = comodo === 'Todos' ? comodos.filter((c) => visiveis.some((t) => t.comodo === c)) : [comodo]
  const linha = (t) => <TaskRow key={t.id} t={t} data={t.data || hoje()} mostrarAtraso onAbrir={setEditando} extra={<span className={'tag-casa ' + (t.tipoCasa || '')}>{NOME_TIPO[t.tipoCasa] || 'Casa'}</span>} />

  return (
    <>
      <RotinaCasa onAbrir={setEditando} />
      <h2>Por cômodo</h2>
      <div className="chips comodos">
        <button className="chip" aria-pressed={comodo === 'Todos'} onClick={() => setComodo('Todos')}>Todos <span className="small muted">{abertos.length}</span></button>
        {comodos.map((c) => <button key={c} className="chip" aria-pressed={comodo === c} onClick={() => setComodo(c)}>{c} {conta(c) > 0 && <span className="small muted">{conta(c)}</span>}</button>)}
      </div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div className="chips">
          <button className="chip" aria-pressed={tipo === 'todos'} onClick={() => setTipo('todos')}>Tudo</button>
          {TIPOS_CASA.map(([k, l]) => <button key={k} className="chip" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{l}</button>)}
        </div>
        <button className="btn sm pri" onClick={() => setNovo({ comodo: comodo === 'Todos' ? comodos[0] : comodo, tipoCasa: tipo === 'todos' ? 'cuidado' : tipo })}><Ico n="plus" /> Item</button>
      </div>

      {grupos.map((c) => {
        const its = visiveis.filter((t) => t.comodo === c)
        return (
          <div key={c}>
            <h2>{c} <span className="aux">{its.length}{its.some((t) => t.estimativa) ? ' · ~' + fmtMin(its.reduce((n, t) => n + (+t.estimativa || 0), 0)) : ''}</span></h2>
            {its.length ? <div className="listcard"><ul className="tasks">{its.map(linha)}</ul></div>
              : <div className="vazio">Nada anotado para {c.toLowerCase()}.<button className="btn sm" onClick={() => setNovo({ comodo: c, tipoCasa: tipo === 'todos' ? 'cuidado' : tipo })}><Ico n="plus" /> Anotar</button></div>}
          </div>
        )
      })}
      {comodo === 'Todos' && !visiveis.length && <div className="vazio" style={{ marginTop: 14 }}>Nada pendente na casa{tipo !== 'todos' ? ' nesse tipo' : ''}. Toque em “+ Item” para anotar o que precisa fazer.</div>}

      <div className="row-actions" style={{ marginTop: 18 }}>
        {feitos.length > 0 && <button className="btn sm" onClick={() => setVerFeitos(!verFeitos)}>{verFeitos ? 'Esconder' : 'Ver'} feitos ({feitos.length})</button>}
        <button className="btn sm" onClick={() => setGerenciar(!gerenciar)}>{gerenciar ? 'Pronto' : 'Editar cômodos'}</button>
      </div>
      {verFeitos && <div className="listcard" style={{ marginTop: 10 }}><ul className="tasks">{feitos.map(linha)}</ul></div>}
      {gerenciar && (
        <div className="card" style={{ marginTop: 10 }}>
          <span className="eyebrow">Cômodos</span>
          <ul className="plain" style={{ marginTop: 8 }}>{comodos.map((c, i) => (
            <li key={c}><input type="text" defaultValue={c} aria-label="Nome do cômodo" style={{ flex: 1 }} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c && !comodos.includes(v)) salvarComodos(comodos.map((x, j) => (j === i ? v : x))) }} />
              <button className="iconbtn" onClick={() => salvarComodos(comodos.filter((x) => x !== c))} aria-label={'Remover ' + c}><Ico n="trash" s={14} /></button></li>))}</ul>
          <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); const v = novoComodo.trim(); if (v && !comodos.includes(v)) salvarComodos([...comodos, v]); setNovoComodo('') }}>
            <input type="text" value={novoComodo} onChange={(e) => setNovoComodo(e.target.value)} placeholder="Novo cômodo" aria-label="Novo cômodo" /><button className="btn sm" type="submit">Adicionar</button>
          </form>
          <p className="small muted" style={{ margin: '8px 0 0' }}>Ao renomear um cômodo, os itens anotados com o nome antigo continuam com ele.</p>
        </div>
      )}
      <p className="small muted" style={{ marginTop: 18 }}>Os itens da casa também aparecem em Semana › Blocos › A planejar, para você colocar num dia. Tarefas rápidas de 10 min ficam em <a href="#pausas">Tarefas de 10 min</a>.</p>

      {novo && <NovoItem padrao={novo} comodos={comodos} onFechar={() => setNovo(null)} />}
      {editando && <EditarTarefa t={editando} comodos={comodos} tiposCasa={TIPOS_CASA} onFechar={() => setEditando(null)} />}
    </>
  )
}

/** Rotina da casa: atividades que se repetem (regar as plantas, trocar roupa de cama…).
 *  Cada uma é uma tarefa recorrente: aparece sozinha na lista de tarefas dos dias escolhidos. */
function RotinaCasa({ onAbrir }) {
  const { lista } = useStore()
  const [nova, setNova] = useState(false)
  const its = lista('tarefa').filter((t) => t.rotinaCasa).sort((a, b) => (a.titulo || '').localeCompare(b.titulo || ''))
  return (
    <>
      <h2>Rotina da casa <span className="aux"><button className="iconbtn" style={{ width: 26, height: 26 }} onClick={() => setNova(true)} aria-label="Nova atividade da rotina" title="Nova atividade"><Ico n="plus" s={14} /></button></span></h2>
      {its.length ? (
        <div className="listcard"><ul className="rotina-casa">{its.map((t) => (
          <li key={t.id}><button onClick={() => onAbrir(t)}>
            <span className="rc-nome">{t.titulo}</span>
            <span className="small muted">{t.recorrencia ? textoRepeticao(t.recorrencia, t.inicio || t.data || hoje()) : 'sem repetição'}</span>
          </button></li>))}</ul></div>
      ) : <p className="small muted">Atividades que se repetem, como regar as plantas. Toque no + e escolha os dias: elas entram sozinhas na lista de tarefas desses dias.</p>}
      {nova && <NovaRotina onFechar={() => setNova(false)} />}
    </>
  )
}

function NovaRotina({ onFechar }) {
  const { criar, toast } = useStore()
  const h = hoje()
  const [nome, setNome] = useState('')
  const [rep, setRep] = useState({ tipo: 'semanal', dias: [new Date(h + 'T12:00').getDay()] })
  const [escolher, setEscolher] = useState(false)
  if (escolher) return <EscolherRepeticao valor={rep} base={h} onChange={(r) => r && setRep(r)} onFechar={() => setEscolher(false)} />
  function salvar(e) {
    e.preventDefault()
    const t = nome.trim()
    if (!t) { toast('Escreva a atividade.'); return }
    criar('tarefa', { titulo: t, rotinaCasa: true, area: 'vida', projetoId: '', inicio: h, data: null, semana: null, recorrencia: rep, feita: false, prioridade: false, estimativa: 0, criadoEm: new Date().toISOString() })
    toast('“' + t + '” · ' + textoRepeticao(rep, h))
    onFechar()
  }
  return (
    <Sheet titulo="Atividade da casa" onFechar={onFechar}>
      <form onSubmit={salvar}>
        <div className="field"><label htmlFor="rc-n">O quê?</label><input type="text" id="rc-n" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: regar as plantas" /></div>
        <div className="field"><label>Repetir</label><button type="button" className="btn" onClick={() => setEscolher(true)}><Ico n="cal" s={14} /> {textoRepeticao(rep, h)}</button></div>
        <div className="navrow"><button type="button" className="btn" onClick={onFechar}>Cancelar</button><button type="submit" className="btn pri">Salvar</button></div>
      </form>
    </Sheet>
  )
}

function NovoItem({ padrao, comodos, onFechar }) {
  const { criar, toast } = useStore()
  const [titulo, setTitulo] = useState('')
  const [comodo, setComodo] = useState(padrao.comodo || comodos[0])
  const [tipoCasa, setTipoCasa] = useState(padrao.tipoCasa || 'cuidado')
  const [est, setEst] = useState(0)
  const [quando, setQuando] = useState('planejar')
  function salvar(e) {
    e.preventDefault()
    const t = titulo.trim()
    if (!t) { toast('Escreva o que precisa fazer.'); return }
    const base = { titulo: t, comodo, tipoCasa, area: 'vida', projetoId: '', estimativa: est || 0, feita: false, criadoEm: new Date().toISOString() }
    if (quando === 'hoje') base.data = hoje()
    else if (quando === 'amanha') base.data = addD(hoje(), 1)
    else if (quando === 'semana') Object.assign(base, { data: null, semana: segunda(hoje()) })
    else Object.assign(base, { data: null, semana: null })
    criar('tarefa', base)
    toast('Anotado em ' + comodo)
    onFechar()
  }
  return (
    <Sheet titulo="Novo item da casa" onFechar={onFechar}>
      <form onSubmit={salvar}>
        <div className="field"><label htmlFor="ci-t">O que precisa fazer?</label><input type="text" id="ci-t" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: trocar o chuveiro, organizar a sapateira" autoFocus /></div>
        <div className="field"><label>Cômodo</label><div className="chips">{comodos.map((c) => <button key={c} type="button" className="chip" aria-pressed={comodo === c} onClick={() => setComodo(c)}>{c}</button>)}</div></div>
        <div className="field"><label>Tipo</label><div className="chips">{TIPOS_CASA.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={tipoCasa === k} onClick={() => setTipoCasa(k)}>{l}</button>)}</div></div>
        <div className="field"><label>Quanto tempo vai levar?</label><Estimativa valor={est} onChange={setEst} /></div>
        <div className="field"><label>Quando</label><div className="chips">{[['planejar', 'Planejar depois'], ['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Esta semana']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={quando === k} onClick={() => setQuando(k)}>{l}</button>)}</div></div>
        <p className="small muted">O que se repete (ex.: regar as plantas) fica na Rotina da casa, no alto da página.</p>
        <div className="navrow"><span /><button className="btn pri" type="submit">Anotar</button></div>
      </form>
    </Sheet>
  )
}
