import { useState } from 'react'
import { useStore } from '../store'
import { MESES, addD, curto, dt, execucao, hoje, porOrdem, segunda, tarefaNoProjeto } from '../util'
import { EditarTarefa, Head, Ico, Tag } from '../ui'

const PASSOS = ['Esvaziar', 'Medir', 'Refletir', 'Projetos', 'Planejar']

function semanaPadrao() {
  const d = new Date().getDay()
  const s = segunda(hoje())
  return d >= 1 && d <= 3 ? addD(s, -7) : s // segunda a quarta: revisa a semana que passou
}

export default function Revisao({ onMapa, ir }) {
  const { lista, um, criar, mudar, remover, toast } = useStore()
  const [seg, setSeg] = useState(semanaPadrao)
  const existente = um('revisao', 'rev-' + seg)
  const [passo, setPasso] = useState(0)
  const [resp, setResp] = useState(() => (existente && existente.respostas) || { funcionou: '', travou: '', ajuste: '' })
  const [editando, setEditando] = useState(null)
  const [novas, setNovas] = useState({})
  const tarefas = lista('tarefa')
  const entrada = tarefas.filter((t) => t.entrada)
  const e = execucao(tarefas, seg)
  const ant = execucao(tarefas, addD(seg, -7))
  const prox = addD(seg, 7)
  const ativos = lista('projeto').filter((p) => p.estado === 'ativo' && !p.paiId).sort(porOrdem)
  const fimSem = addD(seg, 6)
  const titulo = `${dt(seg).getDate()} a ${dt(fimSem).getDate()} de ${MESES[dt(fimSem).getMonth()]}`

  function concluir() {
    criar('revisao', { id: 'rev-' + seg, semana: seg, respostas: resp, execucao: e.pct, concluidaEm: new Date().toISOString() })
    toast('Revisão concluída')
    ir('semana')
  }
  function addTarefa(pid) {
    const t = (novas[pid] || '').trim()
    if (!t) return
    criar('tarefa', { titulo: t, projetoId: pid, semana: prox, data: null, feita: false, criadoEm: new Date().toISOString() })
    setNovas({ ...novas, [pid]: '' })
  }

  return (
    <>
      <Head eyebrow={existente ? 'Revisão já feita · pode rever' : 'Fechar a semana'} titulo="Revisão semanal" q={titulo} onMapa={onMapa} />
      <div className="toolbar" style={{ marginTop: -8 }}>
        <button className="btn sm" onClick={() => setSeg(addD(seg, -7))} aria-label="Semana anterior"><Ico n="left" /></button>
        <button className="btn sm" onClick={() => setSeg(addD(seg, 7))} aria-label="Próxima semana" disabled={seg >= segunda(hoje())}><Ico n="right" /></button>
      </div>
      <div className="steps">{PASSOS.map((p, i) => <button key={p} className={`step ${i === passo ? 'on' : ''} ${i < passo ? 'ok' : ''}`} onClick={() => setPasso(i)}><i />{i + 1}. {p}</button>)}</div>
      <div className="card">
        {passo === 0 && <>
          <h3>Esvaziar a caixa de entrada</h3>
          <p className="muted small">Decida o destino de cada item capturado. Também dá para fazer isso a qualquer momento em <a href="#entrada">Caixa de entrada</a>.</p>
          <ul className="plain" style={{ marginTop: 12 }}>
            {entrada.map((t) => (
              <li key={t.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                <span style={{ flex: '1 1 160px', minWidth: 0 }}>{t.titulo}</span>
                <button className="btn sm" onClick={() => { mudar('tarefa', t.id, { entrada: false, semana: prox, data: null }); toast('Vai para a próxima semana') }}>Próxima semana</button>
                <button className="btn sm" onClick={() => setEditando(t)}>Organizar</button>
                <button className="btn sm" onClick={() => { remover('tarefa', t.id); toast('Descartada') }}>Descartar</button>
              </li>
            ))}
            {!entrada.length && <li className="muted">Caixa de entrada vazia.</li>}
          </ul>
        </>}
        {passo === 1 && <>
          <h3>Medir</h3>
          <div className="exec" style={{ marginTop: 14 }}>
            <div className="big num">{e.pct}%</div>
            <div><b style={{ fontWeight: 600 }}>Execução da semana</b> <span className="small muted">· semana anterior: {ant.pct}%</span></div>
            <div className="bar" style={{ '--c': 'var(--fin)' }}><i style={{ width: e.pct + '%' }} /><span className="goal" style={{ left: '85%' }} /></div>
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>{e.f} de {e.n} tarefas da semana concluídas. Tarefas recorrentes não entram na conta.</p>
        </>}
        {passo === 2 && <>
          <h3>Refletir</h3><p className="muted small">Respostas curtas bastam.</p>
          {[['funcionou', 'O que funcionou?'], ['travou', 'O que travou?'], ['ajuste', 'O que ajusto na próxima semana?']].map(([k, l]) => (
            <div key={k} className="field" style={{ marginTop: 12 }}><label htmlFor={'r-' + k}>{l}</label><textarea id={'r-' + k} value={resp[k] || ''} onChange={(ev) => setResp({ ...resp, [k]: ev.target.value })} /></div>
          ))}
        </>}
        {passo === 3 && <>
          <h3>Checar os projetos</h3><p className="muted small">Algum projeto está parado ou acumulando atrasos?</p>
          {ativos.map((p) => {
            const ts = tarefas.filter((t) => tarefaNoProjeto(t, p.id) && !t.recorrencia)
            const f = ts.filter((t) => t.feita && t.feitaEm && t.feitaEm.slice(0, 10) >= seg && t.feitaEm.slice(0, 10) <= fimSem).length
            const at = ts.filter((t) => !t.feita && t.data && t.data < hoje()).length
            const recente = ts.some((t) => t.feita && t.feitaEm && t.feitaEm.slice(0, 10) >= addD(hoje(), -14))
            return (
              <div key={p.id} className={`ms a-${p.area}`}><span className="ic"><Ico n="flag" /></span>
                <div className="t"><span style={{ fontWeight: 500 }}>{p.nome}</span><div className="small muted">{f} concluída(s) nesta semana</div></div>
                <Tag a={p.area}>{at ? `${at} atrasada${at > 1 ? 's' : ''}` : recente ? 'em ritmo' : 'parado'}</Tag>
              </div>
            )
          })}
        </>}
        {passo === 4 && <>
          <h3>Planejar a semana de {curto(prox)}</h3><p className="muted small">Para cada projeto ativo, o que precisa andar na próxima semana?</p>
          {ativos.map((p) => {
            const planejadas = tarefas.filter((t) => tarefaNoProjeto(t, p.id) && !t.recorrencia && (t.semana === prox || (t.data && t.data >= prox && t.data <= addD(prox, 6))))
            return (
              <div key={p.id} className={`a-${p.area}`} style={{ marginTop: 16 }}>
                <span style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>{p.nome}</span>
                <ul className="subtasks">{planejadas.map((t) => <li key={t.id}>• {t.titulo}</li>)}</ul>
                <form style={{ display: 'flex', gap: 8, marginTop: 6 }} onSubmit={(ev) => { ev.preventDefault(); addTarefa(p.id) }}>
                  <input type="text" value={novas[p.id] || ''} onChange={(ev) => setNovas({ ...novas, [p.id]: ev.target.value })} placeholder="Nova tarefa" aria-label={'Nova tarefa para ' + p.nome} />
                  <button className="btn sm" type="submit">Adicionar</button>
                </form>
              </div>
            )
          })}
        </>}
        <div className="navrow">
          <button className="btn" style={passo === 0 ? { visibility: 'hidden' } : undefined} onClick={() => setPasso(passo - 1)}>Voltar</button>
          {passo < 4 ? <button className="btn pri" onClick={() => setPasso(passo + 1)}>Próximo</button> : <button className="btn pri" onClick={concluir}>Concluir revisão</button>}
        </div>
      </div>
      {editando && <EditarTarefa t={editando} onFechar={() => setEditando(null)} />}
    </>
  )
}
