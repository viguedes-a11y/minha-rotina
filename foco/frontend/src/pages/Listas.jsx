// Listas de reposição (ex.: sprays do PlanetaZen): a lista completa fica fixa;
// tocar num item faz ele subir para “Comprar”; marcar como comprado devolve para a lista.
import { useState } from 'react'
import { useStore } from '../store'
import { Confirmar, Head, Ico, Sheet } from '../ui'
import { novoId } from '../util'

export default function Listas({ onMapa }) {
  const { lista, criar, mudar, toast } = useStore()
  const listas = lista('lista').sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
  const [aberta, setAberta] = useState(null)
  const [nova, setNova] = useState(false)
  const grupos = listas.map((l) => ({ l, itens: (l.itens || []).filter((i) => i.comprar) })).filter((g) => g.itens.length)
  const total = grupos.reduce((n, g) => n + g.itens.length, 0)
  const comprado = (l, id) => mudar('lista', l.id, { itens: (l.itens || []).map((i) => (i.id === id ? { ...i, comprar: false, desde: '' } : i)) })
  const tudo = (l) => mudar('lista', l.id, { itens: (l.itens || []).map((i) => ({ ...i, comprar: false, desde: '' })) })
  async function copiar() {
    const txt = 'Comprar:\n' + grupos.map((g) => `\n${g.l.nome}\n` + g.itens.map((i) => '• ' + i.nome).join('\n')).join('\n')
    try {
      if (navigator.share) await navigator.share({ text: txt })
      else { await navigator.clipboard.writeText(txt); toast('Lista copiada') }
    } catch { /* cancelado */ }
  }

  return (
    <>
      <Head eyebrow="Dia a dia" titulo="Listas" q="O que sempre precisa repor" onMapa={onMapa} foto="listas" />

      <h2 style={{ marginTop: 0 }}>Comprar <span className="aux">{total ? `${total} ite${total > 1 ? 'ns' : 'm'}` : 'nada por enquanto'}</span></h2>
      {total ? (
        <div className="listcard lt-comprar">
          {grupos.map((g) => (
            <div key={g.l.id} className="lt-grupo">
              <div className="lt-grupo-cab"><span className="eyebrow">{g.l.nome}</span>
                {g.itens.length > 1 && <button className="tlink small" onClick={() => { tudo(g.l); toast('Tudo de ' + g.l.nome + ' comprado') }}>comprei tudo</button>}</div>
              <ul className="recados">{g.itens.map((i) => (
                <li key={i.id} className="recado">
                  <button className="rchk" onClick={() => { comprado(g.l, i.id); toast('“' + i.nome + '” comprado') }} aria-label={'Comprado: ' + i.nome} />
                  <span className="rc-txt" style={{ cursor: 'default' }}><span className="rc-n">{i.nome}</span></span>
                </li>))}</ul>
            </div>
          ))}
          <div className="row-actions" style={{ marginTop: 10 }}>
            <button className="btn sm" onClick={copiar}>Copiar / enviar</button>
            <button className="btn sm" onClick={() => { grupos.forEach((g) => tudo(g.l)); toast('Tudo comprado') }}><Ico n="check" s={13} /> Tudo comprado</button>
          </div>
        </div>
      ) : <p className="small muted" style={{ margin: 0 }}>Abra uma lista e toque no que acabou: o item aparece aqui, separado por lista.</p>}

      <h2>Minhas listas <span className="aux">{listas.length}</span></h2>
      <div className="lt-accs">
        {listas.map((l) => {
          const n = (l.itens || []).filter((i) => i.comprar).length
          const on = aberta === l.id
          return (
            <div key={l.id} className={'lt-acc' + (on ? ' on' : '')}>
              <button className="lt-cab" onClick={() => setAberta(on ? null : l.id)} aria-expanded={on}>
                <b>{l.nome}</b>
                <span className="small muted">{(l.itens || []).length} ite{(l.itens || []).length === 1 ? 'm' : 'ns'}</span>
                {n > 0 && <span className="lt-badge">{n}</span>}
                <Ico n={on ? 'up' : 'down'} s={15} />
              </button>
              {on && <div className="lt-corpo"><UmaLista l={l} onApagada={() => setAberta(null)} /></div>}
            </div>
          )
        })}
        <button className="chip ideia" style={{ alignSelf: 'flex-start' }} onClick={() => setNova(true)}><Ico n="plus" s={13} /> Nova lista</button>
      </div>
      {!listas.length && <p className="small muted">Crie listas do que você repõe sempre, como os sprays do PlanetaZen.</p>}
      {nova && <NovaLista onFechar={() => setNova(false)} onCriada={(id) => { setAberta(id); toast('Lista criada') }} ordem={listas.length} criar={criar} />}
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
  const mover = (idx, d) => { const j = idx + d; if (j < 0 || j >= itens.length) return; const c = [...itens]; [c[idx], c[j]] = [c[j], c[idx]]; salvar(c) }
  if (conf) return <Confirmar texto={`Excluir a lista “${l.nome}” e todos os itens dela?`} onSim={() => { remover('lista', l.id); onApagada() }} onNao={() => setConf(false)} />

  return (
    <>
      <div className="lt-acoes"><span className="small muted">Toque no que acabou para pôr no Comprar.</span>
        <button className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => setEditar(!editar)}>{editar ? 'Pronto' : 'Editar'}</button></div>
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
      <form className="captura" style={{ marginTop: 10 }} onSubmit={adicionar}>
        <input type="text" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder={'Novo item em ' + l.nome} aria-label="Novo item da lista" />
        <button className="btn pri" type="submit"><Ico n="plus" /> Adicionar</button>
      </form>
    </>
  )
}
