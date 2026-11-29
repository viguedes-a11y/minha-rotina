// Bolinhas de atalho em Hoje (só foto, sem texto) e a lista “Subir e descer” da casa.
import { useState } from 'react'
import { useStore } from './store'
import { Ico, Img, Sheet } from './ui'

const ATALHOS = [
  ['subir', '/fotos/escada.jpg', 'Subir e descer'],
  ['#recados', '/fotos/diario.jpg', 'Recados'],
  ['#listas', '/fotos/livros.jpg', 'Listas'],
  ['#compras', '/fotos/mesa.jpg', 'Lista de compras'],
  ['#refeicoes', '/fotos/salada.jpg', 'Refeições'],
  ['#pausas', '/fotos/lavanda.jpg', 'Pausas de 10 min'],
]

export function Bolhas() {
  const { lista } = useStore()
  const [subir, setSubir] = useState(false)
  const pend = lista('levar').filter((x) => !x.feito).length
  return (
    <>
      <nav className="bolhas" aria-label="Atalhos">
        {ATALHOS.map(([r, f, nome]) => r === 'subir'
          ? <button key={r} className="bolha" onClick={() => setSubir(true)} aria-label={nome + (pend ? ` (${pend})` : '')} title={nome}><Img src={f} />{pend > 0 && <span className="bolha-n">{pend}</span>}</button>
          : <a key={r} className="bolha" href={r} aria-label={nome} title={nome}><Img src={f} /></a>)}
      </nav>
      {subir && <SubirDescer onFechar={() => setSubir(false)} />}
    </>
  )
}

/** O que levar para cima e para baixo na casa. Riscar = levei (sai da lista). */
export function SubirDescer({ onFechar }) {
  const { lista, criar, remover, toast } = useStore()
  const [texto, setTexto] = useState('')
  const itens = lista('levar').filter((x) => !x.feito).sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''))
  function add(dir) {
    const t = texto.trim()
    if (!t) return
    criar('levar', { texto: t, dir, feito: false, criadoEm: new Date().toISOString() })
    setTexto('')
  }
  const grupo = (dir, titulo, seta) => {
    const l = itens.filter((x) => x.dir === dir)
    return (
      <div className="sd-grupo">
        <span className="sd-tit">{seta} {titulo} <span className="small muted">{l.length || ''}</span></span>
        {l.length ? <ul className="recados">{l.map((x) => (
          <li key={x.id} className="recado">
            <button className="rchk" onClick={() => { remover('levar', x.id); toast('“' + x.texto + '” levado') }} aria-label={'Levei: ' + x.texto} />
            <span className="rc-txt" style={{ cursor: 'default' }}><span className="rc-n">{x.texto}</span></span>
          </li>))}</ul> : <p className="small muted" style={{ margin: '4px 0 0' }}>Nada por enquanto.</p>}
      </div>
    )
  }
  return (
    <Sheet titulo="Subir e descer" onFechar={onFechar}>
      <form className="sd-form" onSubmit={(e) => { e.preventDefault(); add('subir') }}>
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="O que levar? Ex.: caixa de tintas" aria-label="O que levar" autoFocus />
        <div className="sd-botoes">
          <button type="button" className="btn sm" onClick={() => add('subir')}><Ico n="up" s={14} /> Subir</button>
          <button type="button" className="btn sm" onClick={() => add('descer')}><Ico n="down" s={14} /> Descer</button>
        </div>
      </form>
      {grupo('subir', 'Subir', '↑')}
      {grupo('descer', 'Descer', '↓')}
    </Sheet>
  )
}
