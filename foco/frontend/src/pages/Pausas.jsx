import { useState } from 'react'
import { useStore } from '../store'
import { addD, hoje, longo, pomodorosDoBloco } from '../util'
import { Head, Ico } from '../ui'
import { CartaoFoco } from '../foco'

// Ideias para começar a lista. Só viram itens se ela tocar nelas.
const SUGESTOES = ['Lavar a louça', 'Estender a roupa', 'Dobrar roupas', 'Arrumar a cama', 'Varrer a cozinha', 'Limpar a pia', 'Tirar o lixo', 'Regar as plantas', 'Organizar uma gaveta', 'Passar pano no banheiro']

/** Seleção do dia: um registro “pausa_dia” por data, com os itens escolhidos e os já feitos. */
export function usePausasDoDia(data) {
  const { lista, um, criar, mudar } = useStore()
  const itens = lista('pausa').filter((x) => x.ativo !== false).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
  const dia = um('pausa_dia', data) || { selecionadas: [], feitas: [] }
  const sel = (dia.selecionadas || []).map((id) => itens.find((x) => x.id === id)).filter(Boolean)
  const salvar = (patch) => (um('pausa_dia', data) ? mudar('pausa_dia', data, patch) : criar('pausa_dia', { id: data, selecionadas: [], feitas: [], ...patch }))
  return {
    itens, sel, feitas: dia.feitas || [],
    escolher: (id) => { if (!(dia.selecionadas || []).includes(id)) salvar({ selecionadas: [...(dia.selecionadas || []), id] }) },
    tirar: (id) => salvar({ selecionadas: (dia.selecionadas || []).filter((x) => x !== id), feitas: (dia.feitas || []).filter((x) => x !== id) }),
    alternar: (id) => salvar({ feitas: (dia.feitas || []).includes(id) ? dia.feitas.filter((x) => x !== id) : [...(dia.feitas || []), id] }),
  }
}

export default function Pausas({ onMapa }) {
  const { criar, mudar, lista, toast, um } = useStore()
  const [data, setData] = useState(hoje())
  const [nova, setNova] = useState('')
  const [gerenciar, setGerenciar] = useState(false)
  const P = usePausasDoDia(data)
  const livres = P.itens.filter((x) => !P.sel.some((s) => s.id === x.id))
  const feitasN = P.sel.filter((x) => P.feitas.includes(x.id)).length
  const nomes = new Set(lista('pausa').map((x) => (x.nome || '').toLowerCase()))
  // Ideias: lista editável (guardada em config “ideias10”); começa com as sugestões.
  const cfgIdeias = um('config', 'ideias10')
  const todasIdeias = cfgIdeias && Array.isArray(cfgIdeias.lista) ? cfgIdeias.lista : SUGESTOES
  const salvarIdeias = (l) => (cfgIdeias ? mudar('config', 'ideias10', { lista: l }) : criar('config', { id: 'ideias10', lista: l }))
  const [edIdeias, setEdIdeias] = useState(false)
  const [novaIdeia, setNovaIdeia] = useState('')
  const ideias = todasIdeias.filter((n) => !nomes.has(n.toLowerCase()))

  // Pausas de 10 min dos pomodoros do dia (blocos do DRD), em ordem de horário.
  const vagas = []
  for (const b of lista('bloco').filter((x) => x.data === data).sort((x, y) => x.inicio - y.inicio))
    for (const sl of pomodorosDoBloco(b)) if (sl.pausaFim > sl.fim) vagas.push({ b, i: sl.i, hora: sl.fim, pausaId: ((b.pomos || {})[sl.i] || {}).pausaId || '' })
  const marcarVaga = (v, pausaId) => { const pm = v.b.pomos || {}; mudar('bloco', v.b.id, { pomos: { ...pm, [v.i]: { ...(pm[v.i] || {}), pausaId } } }) }
  /** Põe no dia e, se houver, na próxima pausa livre dos pomodoros. */
  function porNoDia(id, nome) {
    P.escolher(id)
    toast(`“${nome}” na lista do dia`)
  }
  function tirarDoDia(id) {
    P.tirar(id)
    for (const v of vagas) if (v.pausaId === id) marcarVaga(v, '')
  }
  function adicionar(nome, escolherHoje = true) {
    const n = nome.trim()
    if (!n) return
    const id = criar('pausa', { nome: n, ativo: true, ordem: lista('pausa').length })
    if (escolherHoje) porNoDia(id, n)
    setNova('')
  }
  const doDia = P.sel

  return (
    <>
      <Head eyebrow="Ritmo 30 + 10" titulo="Tarefas de 10 min" q="Casa em ordem, mente descansada" onMapa={onMapa} />
      <div className="toolbar" style={{ marginTop: -6, justifyContent: 'space-between' }}>
        <span className="small muted">{data === hoje() ? 'Hoje · ' : ''}{longo(data)}</span>
        <div className="daynav">
          <button className="btn sm" onClick={() => setData(addD(data, -1))} aria-label="Dia anterior"><Ico n="left" /></button>
          {data !== hoje() && <button className="btn sm" onClick={() => setData(hoje())}>Hoje</button>}
          <button className="btn sm" onClick={() => setData(addD(data, 1))} aria-label="Próximo dia"><Ico n="right" /></button>
        </div>
      </div>

      {data === hoje() && <CartaoFoco />}

      <h2>Tarefas do dia <span className="aux">{feitasN} de {P.sel.length} feitas{P.sel.length ? ` · ${P.sel.length * 10} min` : ''}</span></h2>
      {doDia.length ? (
        <ul className="log">
          {doDia.map((x) => { const f = P.feitas.includes(x.id); return (
            <li key={x.id}>
              <span className="n" style={{ textDecoration: f ? 'line-through' : 'none', color: f ? 'var(--ink-3)' : undefined }}>{x.nome}</span>
              <button className="iconbtn" onClick={() => tirarDoDia(x.id)} aria-label={'Tirar ' + x.nome + ' do dia'}><Ico n="trash" s={15} /></button>
              <button className={`rchk ${f ? 'v2' : ''}`} onClick={() => P.alternar(x.id)} aria-label={'Feito: ' + x.nome}>{f && <Ico n="check" s={11} />}</button>
            </li>) })}
        </ul>
      ) : <div className="vazio">Nenhuma tarefa escolhida para este dia.<span className="small">Toque nas tarefas abaixo para colocar no dia.</span></div>}

      <h2>Escolher para o dia <span className="aux">toque para adicionar</span></h2>
      <div className="chips">
        {livres.map((x) => <button key={x.id} className="chip" onClick={() => porNoDia(x.id, x.nome)}><Ico n="plus" s={13} /> {x.nome}</button>)}
        {!livres.length && P.itens.length > 0 && <span className="small muted">Todas as tarefas da lista já estão no dia.</span>}
      </div>
      <form className="captura" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); adicionar(nova) }}>
        <input type="text" value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova tarefa de 10 min (ex.: limpar o espelho)" aria-label="Nova tarefa de 10 minutos" />
        <button className="btn pri" type="submit"><Ico n="plus" /> Adicionar</button>
      </form>

      <h2>Ideias <span className="aux">{edIdeias
        ? <button className="tlink" style={{ textDecoration: 'underline' }} onClick={() => setEdIdeias(false)}>Pronto</button>
        : <>toque para pôr no dia <button className="iconbtn lapis-sec" style={{ verticalAlign: 'middle' }} onClick={() => setEdIdeias(true)} aria-label="Editar ideias" title="Editar ideias"><Ico n="pen" s={13} /></button></>}</span></h2>
      {edIdeias ? (
        <div className="card" style={{ padding: 12 }}>
          <ul className="plain">{todasIdeias.map((n, i) => (
            <li key={n + i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="text" defaultValue={n} aria-label="Ideia" style={{ flex: 1 }} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== n) salvarIdeias(todasIdeias.map((x, j) => (j === i ? v : x))) }} />
              <button className="iconbtn" onClick={() => salvarIdeias(todasIdeias.filter((_, j) => j !== i))} aria-label={'Apagar ' + n}><Ico n="trash" s={14} /></button>
            </li>))}</ul>
          <form style={{ display: 'flex', gap: 8, marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); const v = novaIdeia.trim(); if (v && !todasIdeias.some((x) => x.toLowerCase() === v.toLowerCase())) salvarIdeias([...todasIdeias, v]); setNovaIdeia('') }}>
            <input type="text" value={novaIdeia} onChange={(e) => setNovaIdeia(e.target.value)} placeholder="Nova ideia de 10 min" aria-label="Nova ideia" />
            <button className="btn sm" type="submit"><Ico n="plus" /> Pôr</button>
          </form>
        </div>
      ) : ideias.length > 0 ? <>
        <div className="chips">{ideias.map((n) => <button key={n} className="chip ideia" onClick={() => adicionar(n, true)}><Ico n="plus" s={13} /> {n}</button>)}</div>
        <p className="small muted" style={{ margin: '8px 0 0' }}>Ao tocar, a ideia entra no dia e fica guardada na sua lista para os próximos dias.</p>
      </> : <p className="small muted">{todasIdeias.length ? 'Todas as ideias já estão na sua lista.' : 'Sem ideias. Toque no lápis para escrever algumas.'}</p>}

      {P.itens.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <button className="btn sm" onClick={() => setGerenciar(!gerenciar)}>{gerenciar ? 'Pronto' : 'Editar minha lista'}</button>
          {gerenciar && <ul className="log" style={{ marginTop: 10 }}>
            {P.itens.map((x) => <li key={x.id}><input type="text" defaultValue={x.nome} aria-label="Nome" onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== x.nome) mudar('pausa', x.id, { nome: v }) }} style={{ flex: 1 }} />
              <button className="iconbtn" onClick={() => mudar('pausa', x.id, { ativo: false })} aria-label={'Remover ' + x.nome + ' da lista'}><Ico n="trash" s={15} /></button></li>)}
          </ul>}
        </div>
      )}
      <p className="small muted" style={{ marginTop: 22 }}>Seu ritmo: 30 minutos de trabalho e 10 minutos de casa. As tarefas escolhidas aparecem também em Hoje; no intervalo do foco você escolhe qual fazer.</p>
    </>
  )
}
