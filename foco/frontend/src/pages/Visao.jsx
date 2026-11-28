import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, curto, hoje, novoId, porOrdem } from '../util'
import { Bar, FotoBotao, Head, Ico, Img, Lavanda, Seg, Tag } from '../ui'

const ANO_ATUAL = String(new Date().getFullYear())

export default function Visao({ onMapa }) {
  const { um, lista, mudar, lote, toast } = useStore()
  const visao = um('visao', 'principal') || { ano: 2031, texto: '', frase: '', areas: {} }
  const metasTodas = lista('meta')
  const anos = [...new Set([ANO_ATUAL, String(+ANO_ATUAL + 1), ...metasTodas.map((m) => m.ano)])].sort()
  const [ano, setAno] = useState(() => (metasTodas.some((m) => m.ano === ANO_ATUAL) ? ANO_ATUAL : String(+ANO_ATUAL + 1)))
  const [ed, setEd] = useState(null) // rascunho em edição

  function editar() {
    setEd({ visao: JSON.parse(JSON.stringify(visao)), metas: JSON.parse(JSON.stringify(metasTodas)), removidas: [] })
    window.scrollTo(0, 0)
  }
  function salvar() {
    const v = { ...ed.visao, rascunho: false }
    mudar('visao', 'principal', v)
    const ops = ed.metas.map((m) => ({ op: 'criar', tipo: 'meta', id: m.id, dados: m }))
    ed.removidas.forEach((id) => ops.push({ op: 'remover', tipo: 'meta', id }))
    if (ops.length) lote(ops)
    setEd(null)
    toast('Visão salva')
  }
  const V = ed ? ed.visao : visao
  const metas = (ed ? ed.metas : metasTodas).filter((m) => m.ano === ano).sort(porOrdem)
  const fotoVisao = (patch) => mudar('visao', 'principal', patch)
  const fotoArea = (a, u) => fotoVisao({ areas: { ...(visao.areas || {}), [a]: { ...((visao.areas || {})[a] || {}), foto: u } } })
  const lapis = (onFoto, pos = { right: 8, bottom: 8 }) => <span style={{ position: 'absolute', zIndex: 2, ...pos }}><FotoBotao icone onFoto={onFoto} /></span>
  const setV = (k, val) => setEd((e) => ({ ...e, visao: { ...e.visao, [k]: val } }))
  const setArea = (a, k, val) => setEd((e) => ({ ...e, visao: { ...e.visao, areas: { ...e.visao.areas, [a]: { ...(e.visao.areas[a] || {}), [k]: val } } } }))
  const setMeta = (id, k, val) => setEd((e) => ({ ...e, metas: e.metas.map((m) => (m.id === id ? { ...m, [k]: val } : m)) }))
  const marcos = lista('marco').filter((m) => m.data >= hoje()).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(0, 6)
  const mood = V.mural || []

  return (
    <>
      {ed && <div className="savebar"><span className="st">Editando. Toque em “Salvar” para guardar.</span><button className="btn sm" onClick={() => setEd(null)}>Cancelar</button><button className="btn pri sm" onClick={salvar}>Salvar</button></div>}
      <Head eyebrow="Visão de vida · próximos 5 anos" titulo="Visão e metas" q="Onde quero chegar · O que quero conquistar" onMapa={onMapa}
        botoes={!ed && <button className="rbtn" onClick={editar} aria-label="Editar minha visão" title="Editar"><Ico n="pen" /></button>} />

      <div className="hero">
        <Img src={V.heroFoto} />
        <div className="ht"><div className="eyebrow">Onde quero chegar</div><h1>Minha vida em {ed ? <input type="number" className="ed" value={V.ano} onChange={(e) => setV('ano', +e.target.value)} style={{ width: 110, display: 'inline-block', fontSize: 28 }} aria-label="Ano da visão" /> : V.ano}</h1></div>
        {ed ? <span style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }}><FotoBotao onFoto={(u) => setV('heroFoto', u)} /></span> : lapis((u) => fotoVisao({ heroFoto: u }), { top: 12, right: 12 })}
      </div>

      {ed ? (
        <>
          <h2>Minha visão</h2>
          <textarea className="ed serif" rows={7} value={V.texto} onChange={(e) => setV('texto', e.target.value)} aria-label="Minha visão" placeholder="Como é a minha vida daqui a 5 anos?" />
          <h2>Frase do ano</h2>
          <input type="text" className="ed serif" value={V.frase} onChange={(e) => setV('frase', e.target.value)} aria-label="Frase do ano" />
        </>
      ) : (
        <>
          <div className="card" style={{ marginTop: 16 }}><p className="statement">{V.texto || 'Toque no lápis para escrever sua visão.'}</p></div>
          {V.frase && <div className="quote" style={{ marginTop: 12 }}><div className="t"><div className="eyebrow">Frase do ano</div><p>{V.frase}</p></div><Lavanda /></div>}
        </>
      )}

      <h2>Por área da vida <span className="aux">o que quero em {V.ano}</span></h2>
      <div className="grid2">
        {Object.keys(AREAS).map((a) => {
          const x = (V.areas || {})[a] || {}
          return (
            <div key={a} className={`gcard a-${a}`}>
              <div className="gimg"><Img src={x.foto} />{ed ? <span style={{ position: 'absolute', right: 8, bottom: 8 }}><FotoBotao onFoto={(u) => setArea(a, 'foto', u)} /></span> : lapis((u) => fotoArea(a, u))}</div>
              <div className="gbody"><Tag a={a} />
                {ed ? <textarea className="ed" value={x.texto || ''} onChange={(e) => setArea(a, 'texto', e.target.value)} aria-label={'Visão para ' + AREAS[a]} /> : <p>{x.texto || '—'}</p>}
              </div>
            </div>
          )
        })}
      </div>

      <h2>Metas anuais <span className="aux">o que quero conquistar</span></h2>
      <div className="toolbar" style={{ marginTop: 0 }}><Seg itens={anos.map((y) => [y, y])} valor={ano} onChange={setAno} /></div>
      <div className="grid2">
        {metas.map((m) => ed ? (
          <div key={m.id} className={`gcard a-${m.area}`}>
            <div className="gimg"><Img src={m.foto} /><span style={{ position: 'absolute', right: 8, bottom: 8 }}><FotoBotao onFoto={(u) => setMeta(m.id, 'foto', u)} /></span></div>
            <div className="gbody">
              <input className="ed" value={m.nome} onChange={(e) => setMeta(m.id, 'nome', e.target.value)} aria-label="Nome da meta" />
              <select className="ed" value={m.area} onChange={(e) => setMeta(m.id, 'area', e.target.value)} aria-label="Área">{Object.entries(AREAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <input className="ed" value={m.detalhe || ''} onChange={(e) => setMeta(m.id, 'detalhe', e.target.value)} placeholder="Como medir" aria-label="Como medir" />
              <input className="ed" value={m.prazo || ''} onChange={(e) => setMeta(m.id, 'prazo', e.target.value)} placeholder="Prazo" aria-label="Prazo" />
              <label className="small muted" htmlFor={'mp' + m.id}>Progresso {m.progresso || 0}%</label>
              <input type="range" id={'mp' + m.id} min="0" max="100" step="5" value={m.progresso || 0} onChange={(e) => setMeta(m.id, 'progresso', +e.target.value)} />
              <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setEd((e) => ({ ...e, metas: e.metas.filter((x) => x.id !== m.id), removidas: [...e.removidas, m.id] }))}><Ico n="trash" /> Remover</button>
            </div>
          </div>
        ) : (
          <div key={m.id} className={`gcard a-${m.area}`}>
            <div className="gimg"><Img src={m.foto} />{lapis((u) => mudar('meta', m.id, { foto: u }))}</div>
            <div className="gbody"><Tag a={m.area} /><span className="nm">{m.nome}</span>
              {m.detalhe && <span className="ln num" style={{ color: 'var(--d)' }}>{m.detalhe}</span>}
              <Bar v={m.progresso} a={m.area} />
              {m.prazo && <span className="ln"><Ico n="cal" /> Prazo: {m.prazo}</span>}
            </div>
          </div>
        ))}
        {ed && <button className="gcard add" onClick={() => setEd((e) => ({ ...e, metas: [...e.metas, { id: novoId(), ano, nome: 'Nova meta', area: 'vida', progresso: 0, detalhe: '', prazo: 'dez ' + ano, foto: '', ordem: metas.length }] }))}><Ico n="plus" /> Meta de {ano}</button>}
        {!ed && !metas.length && <div className="vazio" style={{ gridColumn: '1/-1' }}>Nenhuma meta para {ano}.<button className="btn sm" onClick={editar}><Ico n="pen" /> Escrever metas</button></div>}
      </div>

      <h2>Mural de inspiração</h2>
      <div className="mural">
        {mood.map((u, i) => (
          <div key={i} className="mural-item"><Img src={u} />{ed && <button className="iconbtn mural-x" onClick={() => setV('mural', mood.filter((_, j) => j !== i))} aria-label="Tirar foto do mural"><Ico n="trash" s={15} /></button>}</div>
        ))}
        {ed ? <div className="mural-item add"><FotoBotao rotulo="Adicionar" onFoto={(u) => setV('mural', [...mood, u])} /></div>
          : <div className="mural-item add"><FotoBotao rotulo="Adicionar" onFoto={(u) => fotoVisao({ mural: [...(visao.mural || []), u] })} /></div>}
      </div>
      {!mood.length && !ed && <p className="small muted">Junte fotos que lembram a vida que você quer. Elas aparecem no mural do painel.</p>}

      <h2>Próximos marcos</h2>
      {marcos.length ? <div className="listcard">{marcos.map((m) => <div key={m.id} className={`ms a-${m.area || 'neutro'}`}><span className="ic"><Ico n="star" /></span><div className="t"><span style={{ fontWeight: 500 }}>{m.titulo}</span><div className="small muted">{AREAS[m.area] || ''}</div></div><span className="dt">{curto(m.data)}</span></div>)}</div>
        : <p className="small muted">Os marcos que você criar dentro dos projetos aparecem aqui.</p>}
      {visao.rascunho && !ed && <p className="credit">Esta visão é um rascunho escrito a partir dos seus projetos. Toque no lápis para escrever com suas palavras.</p>}
    </>
  )
}
