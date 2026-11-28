import { useState } from 'react'
import { useStore } from '../store'
import { addD, hoje, longo } from '../util'
import { Head, Ico } from '../ui'
import { acoes, mmss, useTimer, duracao } from '../timer'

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
  const { criar, mudar, lista, toast } = useStore()
  const [data, setData] = useState(hoje())
  const [nova, setNova] = useState('')
  const [gerenciar, setGerenciar] = useState(false)
  const P = usePausasDoDia(data)
  const livres = P.itens.filter((x) => !P.sel.some((s) => s.id === x.id))
  const feitasN = P.sel.filter((x) => P.feitas.includes(x.id)).length
  const nomes = new Set(lista('pausa').map((x) => (x.nome || '').toLowerCase()))
  const ideias = SUGESTOES.filter((n) => !nomes.has(n.toLowerCase()))

  function adicionar(nome, escolherHoje = true) {
    const n = nome.trim()
    if (!n) return
    const id = criar('pausa', { nome: n, ativo: true, ordem: lista('pausa').length })
    if (escolherHoje) P.escolher(id)
    setNova('')
  }

  return (
    <>
      <Head eyebrow="Ritmo 30 + 10" titulo="Pausas de 10 min" q="Casa em ordem, mente descansada" onMapa={onMapa} />
      <div className="toolbar" style={{ marginTop: -6, justifyContent: 'space-between' }}>
        <span className="small muted">{data === hoje() ? 'Hoje · ' : ''}{longo(data)}</span>
        <div className="daynav">
          <button className="btn sm" onClick={() => setData(addD(data, -1))} aria-label="Dia anterior"><Ico n="left" /></button>
          {data !== hoje() && <button className="btn sm" onClick={() => setData(hoje())}>Hoje</button>}
          <button className="btn sm" onClick={() => setData(addD(data, 1))} aria-label="Próximo dia"><Ico n="right" /></button>
        </div>
      </div>

      {data === hoje() && <Cronometro proxima={P.sel.find((x) => !P.feitas.includes(x.id))} onFeita={P.alternar} />}

      <h2>Pausas do dia <span className="aux">{feitasN} de {P.sel.length} feitas{P.sel.length ? ` · ${P.sel.length * 10} min` : ''}</span></h2>
      {P.sel.length ? (
        <ul className="log">
          {P.sel.map((x, i) => { const f = P.feitas.includes(x.id); return (
            <li key={x.id}>
              <span className="small muted num" style={{ width: 22 }}>{i + 1}º</span>
              <span className="n" style={{ textDecoration: f ? 'line-through' : 'none', color: f ? 'var(--ink-3)' : undefined }}>{x.nome}</span>
              <button className="iconbtn" onClick={() => P.tirar(x.id)} aria-label={'Tirar ' + x.nome + ' do dia'}><Ico n="trash" s={15} /></button>
              <button className={`rchk ${f ? 'v2' : ''}`} onClick={() => P.alternar(x.id)} aria-label={'Feito: ' + x.nome}>{f && <Ico n="check" s={11} />}</button>
            </li>) })}
        </ul>
      ) : <div className="vazio">Nenhuma pausa escolhida para este dia.<span className="small">Toque nas tarefas abaixo para colocar no dia.</span></div>}

      <h2>Escolher para o dia <span className="aux">toque para adicionar</span></h2>
      <div className="chips">
        {livres.map((x) => <button key={x.id} className="chip" onClick={() => P.escolher(x.id)}><Ico n="plus" s={13} /> {x.nome}</button>)}
        {!livres.length && P.itens.length > 0 && <span className="small muted">Todas as tarefas da lista já estão no dia.</span>}
      </div>
      <form className="captura" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); adicionar(nova) }}>
        <input type="text" value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova tarefa de 10 min (ex.: limpar o espelho)" aria-label="Nova tarefa de 10 minutos" />
        <button className="btn pri" type="submit"><Ico n="plus" /> Adicionar</button>
      </form>

      {ideias.length > 0 && <>
        <h2>Ideias <span className="aux">toque para pôr na sua lista</span></h2>
        <div className="chips">{ideias.map((n) => <button key={n} className="chip ideia" onClick={() => { adicionar(n, false); toast('“' + n + '” está na sua lista') }}><Ico n="plus" s={13} /> {n}</button>)}</div>
      </>}

      {P.itens.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <button className="btn sm" onClick={() => setGerenciar(!gerenciar)}>{gerenciar ? 'Pronto' : 'Editar minha lista'}</button>
          {gerenciar && <ul className="log" style={{ marginTop: 10 }}>
            {P.itens.map((x) => <li key={x.id}><input type="text" defaultValue={x.nome} aria-label="Nome" onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== x.nome) mudar('pausa', x.id, { nome: v }) }} style={{ flex: 1 }} />
              <button className="iconbtn" onClick={() => mudar('pausa', x.id, { ativo: false })} aria-label={'Remover ' + x.nome + ' da lista'}><Ico n="trash" s={15} /></button></li>)}
          </ul>}
        </div>
      )}
      <p className="small muted" style={{ marginTop: 22 }}>Seu ritmo: 30 minutos de trabalho e 10 minutos de casa. As pausas escolhidas aparecem também no painel de Hoje.</p>
    </>
  )
}

function Cronometro({ proxima, onFeita }) {
  const t = useTimer(proxima ? proxima.nome : '')
  const [trab, setTrab] = useState(t.trab)
  const [casa, setCasa] = useState(t.casa)
  const pct = t.rodando ? 100 - Math.round((t.resta / duracao(t)) * 100) : 0
  const emCasa = t.rodando && t.fase === 'casa'
  return (
    <div className={'card crono ' + (emCasa ? 'casa' : '')}>
      <div className="row-actions" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">{!t.rodando ? 'Cronômetro' : emCasa ? 'Pausa de casa' : 'Trabalho · ciclo ' + t.ciclo}</span>
        {t.rodando && t.pausadoEm > 0 && <span className="small muted">pausado</span>}
      </div>
      <div className="crono-t num">{mmss(t.rodando ? t.resta : trab * 60000)}</div>
      {t.rodando && <div className="bar a-fin" style={{ height: 6 }}><i style={{ width: pct + '%' }} /></div>}
      <p className="crono-prox">
        {emCasa ? (proxima ? <>Agora: <b>{proxima.nome}</b></> : 'Levante, respire e cuide da casa.')
          : proxima ? <>Na próxima pausa: <b>{proxima.nome}</b></> : <span className="muted">Escolha abaixo as pausas do dia.</span>}
      </p>
      {!t.rodando ? (
        <>
          <div className="crono-cfg">
            <span className="small muted">Trabalho</span>
            <div className="chips">{[25, 30, 45, 50].map((m) => <button key={m} className="chip" aria-pressed={trab === m} onClick={() => setTrab(m)}>{m} min</button>)}</div>
            <span className="small muted">Casa</span>
            <div className="chips">{[5, 10, 15].map((m) => <button key={m} className="chip" aria-pressed={casa === m} onClick={() => setCasa(m)}>{m} min</button>)}</div>
          </div>
          <button className="btn pri" style={{ justifyContent: 'center', width: '100%', marginTop: 12 }} onClick={() => acoes.comecar(trab, casa)}>Começar {trab} + {casa}</button>
        </>
      ) : (
        <div className="row-actions" style={{ marginTop: 12 }}>
          {t.pausadoEm ? <button className="btn pri" onClick={acoes.continuar}>Continuar</button> : <button className="btn" onClick={acoes.pausar}>Pausar</button>}
          {emCasa && proxima && <button className="btn pri" onClick={() => onFeita(proxima.id)}><Ico n="check" s={13} /> Feito</button>}
          <button className="btn" onClick={acoes.pular}>{emCasa ? 'Voltar ao trabalho' : 'Ir para a pausa'}</button>
          <button className="btn danger" onClick={acoes.parar}>Parar</button>
        </div>
      )}
      <p className="small muted" style={{ margin: '10px 0 0' }}>No fim de cada fase toca um som. Com o Foco instalado na tela de início, também chega um aviso.</p>
    </div>
  )
}
