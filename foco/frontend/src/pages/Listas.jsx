// Listas de reposição (ex.: sprays do PlanetaZen): a lista completa fica fixa;
// tocar num item faz ele subir para “Comprar”; marcar como comprado devolve para a lista.
import { useState } from 'react'
import { useStore } from '../store'
import { Confirmar, Head, Ico, Sheet } from '../ui'
import { novoId } from '../util'

export default function Listas({ onMapa }) {
  const { lista, criar, toast } = useStore()
  const listas = lista('lista').sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
  const [selId, setSelId] = useState(null)
  const [nova, setNova] = useState(false)
  const sel = listas.find((l) => l.id === selId) || listas[0] || null

  return (
    <>
      <Head eyebrow="Dia a dia" titulo="Listas" q="O que sempre precisa repor" onMapa={onMapa} />
      <div className="chips" style={{ marginTop: -4, marginBottom: 14 }}>
        {listas.map((l) => { const n = (l.itens || []).filter((i) => i.comprar).length; return (
          <button key={l.id} className="chip" aria-pressed={sel && sel.id === l.id} onClick={() => setSelId(l.id)}>{l.nome}{n ? <span className="lt-badge">{n}</span> : null}</button>) })}
        <button className="chip ideia" onClick={() => setNova(true)}><Ico n="plus" s={13} /> Nova lista</button>
      </div>
      {sel ? <UmaLista key={sel.id} l={sel} onApagada={() => setSelId(null)} />
        : <div className="vazio">Nenhuma lista ainda. Crie listas do que você repõe sempre, como os sprays do PlanetaZen.<button className="btn sm pri" onClick={() => setNova(true)}><Ico n="plus" /> Criar a primeira lista</button></div>}
      {nova && <NovaLista onFechar={() => setNova(false)} onCriada={(id) => { setSelId(id); toast('Lista criada') }} ordem={listas.length} criar={criar} />}
    </>
  )
}

function NovaLista({ onFechar, onCriada, ordem, criar }) {
  const [nome, setNome] = useState('')
  const [itens, setItens] = useState('')
  function salvar(e) {
    e.preventDefault()
    const n = nome.trim()
    if (!n) return
    const its = itens.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => ({ id: novoId(), nome: x, comprar: false }))
    const id = criar('lista', { nome: n, itens: its, ordem, criadoEm: new Date().toISOString() })
    onCriada(id)
    onFechar()
  }
  return (
    <Sheet titulo="Nova lista" onFechar={onFechar}>
      <form onSubmit={salvar}>
        <div className="field"><label htmlFor="nl-n">Nome</label><input type="text" id="nl-n" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Sprays PlanetaZen, Farmácia, Material de limpeza" /></div>
        <div className="field"><label htmlFor="nl-i">Itens <span className="small muted" style={{ fontWeight: 400 }}>(um por linha, opcional)</span></label>
          <textarea id="nl-i" value={itens} onChange={(e) => setItens(e.target.value)} placeholder={'Spray dourado\nSpray branco\nVerniz fosco'} rows={6} /></div>
        <div className="navrow"><button type="button" className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" type="submit">Criar lista</button></div>
      </form>
    </Sheet>
  )
}

function UmaLista({ l, onApagada }) {
  const { mudar, remover, toast } = useStore()
  const [novo, setNovo] = useState('')
  const [editar, setEditar] = useState(false)
  const [conf, setConf] = useState(false)
  const itens = l.itens || []
  const comprar = itens.filter((i) => i.comprar)
  const salvar = (its) => mudar('lista', l.id, { itens: its })
  const alternar = (id) => salvar(itens.map((i) => (i.id === id ? { ...i, comprar: !i.comprar, desde: !i.comprar ? new Date().toISOString() : '' } : i)))
  function adicionar(e) {
    e.preventDefault()
    const n = novo.trim()
    if (!n) return
    if (itens.some((i) => i.nome.toLowerCase() === n.toLowerCase())) { toast('“' + n + '” já está na lista'); return }
    salvar([...itens, { id: novoId(), nome: n, comprar: false }])
    setNovo('')
  }
  async function copiar() {
    const txt = `${l.nome} — comprar:\n` + comprar.map((i) => '• ' + i.nome).join('\n')
    try {
      if (navigator.share) await navigator.share({ text: txt })
      else { await navigator.clipboard.writeText(txt); toast('Lista copiada') }
    } catch { /* cancelado */ }
  }
  const mover = (idx, d) => { const j = idx + d; if (j < 0 || j >= itens.length) return; const c = [...itens]; [c[idx], c[j]] = [c[j], c[idx]]; salvar(c) }
  if (conf) return <Confirmar texto={`Excluir a lista “${l.nome}” e todos os itens dela?`} onSim={() => { remover('lista', l.id); onApagada() }} onNao={() => setConf(false)} />

  return (
    <>
      <h2 style={{ marginTop: 6 }}>Comprar <span className="aux">{comprar.length ? `${comprar.length} ite${comprar.length > 1 ? 'ns' : 'm'}` : 'nada por enquanto'}</span></h2>
      {comprar.length ? (
        <div className="listcard lt-comprar">
          <ul className="recados">{comprar.map((i) => (
            <li key={i.id} className="recado">
              <button className="rchk" onClick={() => { alternar(i.id); toast('“' + i.nome + '” comprado') }} aria-label={'Comprado: ' + i.nome} />
              <span className="rc-txt" style={{ cursor: 'default' }}><span className="rc-n">{i.nome}</span></span>
            </li>))}</ul>
          <div className="row-actions" style={{ marginTop: 8 }}>
            <button className="btn sm" onClick={copiar}>Copiar / enviar</button>
            <button className="btn sm" onClick={() => { salvar(itens.map((i) => ({ ...i, comprar: false, desde: '' }))); toast('Tudo comprado') }}><Ico n="check" s={13} /> Tudo comprado</button>
          </div>
        </div>
      ) : <p className="small muted" style={{ margin: 0 }}>Toque num item da lista abaixo quando ele acabar: ele sobe para cá.</p>}

      <h2>{l.nome} <span className="aux">{itens.length} ite{itens.length === 1 ? 'm' : 'ns'} · <button className="tlink" style={{ textDecoration: 'underline' }} onClick={() => setEditar(!editar)}>{editar ? 'Pronto' : 'Editar'}</button></span></h2>
      {!editar ? (
        <div className="lt-itens">
          {itens.map((i) => (
            <button key={i.id} className={'lt-item' + (i.comprar ? ' on' : '')} onClick={() => alternar(i.id)} aria-pressed={!!i.comprar} title={i.comprar ? 'Tirar do comprar' : 'Pôr no comprar'}>
              <span>{i.nome}</span>{i.comprar ? <span className="lt-tag">no comprar</span> : <Ico n="up" s={13} />}
            </button>))}
          {!itens.length && <p className="small muted">Lista vazia. Adicione os itens abaixo.</p>}
        </div>
      ) : (
        <div className="card" style={{ padding: 12 }}>
          <div className="field"><label htmlFor="lt-nome">Nome da lista</label>
            <input type="text" id="lt-nome" defaultValue={l.nome} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== l.nome) mudar('lista', l.id, { nome: v }) }} /></div>
          <ul className="plain">{itens.map((i, k) => (
            <li key={i.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="text" defaultValue={i.nome} aria-label="Nome do item" style={{ flex: 1 }} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== i.nome) salvar(itens.map((x) => (x.id === i.id ? { ...x, nome: v } : x))) }} />
              <button className="iconbtn" onClick={() => mover(k, -1)} aria-label={'Subir ' + i.nome} disabled={k === 0}><Ico n="up" s={14} /></button>
              <button className="iconbtn" onClick={() => mover(k, 1)} aria-label={'Descer ' + i.nome} disabled={k === itens.length - 1}><Ico n="down" s={14} /></button>
              <button className="iconbtn" onClick={() => salvar(itens.filter((x) => x.id !== i.id))} aria-label={'Remover ' + i.nome}><Ico n="trash" s={14} /></button>
            </li>))}</ul>
          <button className="btn sm danger" style={{ marginTop: 10 }} onClick={() => setConf(true)}><Ico n="trash" /> Excluir lista</button>
        </div>
      )}
      <form className="captura" style={{ marginTop: 12 }} onSubmit={adicionar}>
        <input type="text" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder={'Novo item em ' + l.nome} aria-label="Novo item da lista" />
        <button className="btn pri" type="submit"><Ico n="plus" /> Adicionar</button>
      </form>
    </>
  )
}
