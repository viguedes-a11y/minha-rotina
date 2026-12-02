// Bolinhas de atalho em Hoje (só foto, sem texto) e a lista “Subir e descer” da casa.
import { useState } from 'react'
import { useStore } from './store'
import { CapaPagina, Ico, Img, Sheet, useFotoPagina } from './ui'

const ATALHOS = [
  ['#visao', '', 'Visão e metas', 'Visão'],
  ['subir', '/fotos/escada.jpg', 'Subir e descer', 'Subir'],
  ['#listas', '/fotos/livros.jpg', 'Listas', 'Listas'],
  ['#insights', '/fotos/escrita.jpg', 'Insights', 'Insights'],
  ['#refeicoes', '/fotos/salada.jpg', 'Refeições', 'Refeições'],
  ['#compras', '/fotos/mesa.jpg', 'Comprar', 'Comprar'],
  ['#pausas', '/fotos/lavanda.jpg', 'Tarefas de 10 min', '10 min'],
]

/** Olho em traço fino, no estilo dos ícones desenhados das bolinhas. */
const Olho = () => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 24c4.5-7.5 11.5-12 19-12s14.5 4.5 19 12c-4.5 7.5-11.5 12-19 12S9.5 31.5 5 24z" />
    <circle cx="24" cy="24" r="6.5" /><circle cx="24" cy="24" r="2" fill="currentColor" />
    <path d="M24 6v3M13 9l1.6 2.6M35 9l-1.6 2.6" />
  </svg>
)

export function Bolhas() {
  const { lista } = useStore()
  const [subir, setSubir] = useState(false)
  const pend = lista('levar').filter((x) => !x.feito).length
  const { de, temFoto } = useFotoPagina()
  const fotoDe = (r, f) => de(r.replace('#', '')) || f
  return (
    <>
      <nav className="bolhas" aria-label="Atalhos">
        {ATALHOS.map(([r, f, nome, curto]) => {
          const dentro = <><span className="bolha-c">{r === '#visao' && !temFoto('visao') ? <span className="bolha-olho"><Olho /></span> : <Img src={fotoDe(r, f)} />}{r === 'subir' && pend > 0 && <span className="bolha-n">{pend}</span>}</span><span className="bolha-l">{curto}</span></>
          return r === 'subir'
            ? <button key={r} className="bolha" onClick={() => setSubir(true)} aria-label={nome + (pend ? ` (${pend})` : '')} title={nome}>{dentro}</button>
            : <a key={r} className="bolha" href={r} aria-label={nome} title={nome}>{dentro}</a>
        })}
      </nav>
      {subir && <SubirDescer onFechar={() => setSubir(false)} />}
    </>
  )
}

// Lugares da casa, de baixo para cima (a ordem define se é subir ou descer).
export const LUGARES = ['Garagem', 'Hall', 'Casa', 'Cobertura']
const PREP = { Garagem: 'Na garagem', Hall: 'No hall', Casa: 'Na casa', Cobertura: 'Na cobertura' }
const ler = (k, d) => { try { return localStorage.getItem(k) || d } catch { return d } }
const gravar = (k, v) => { try { localStorage.setItem(k, v) } catch { /* sem armazenamento */ } }

/** O que levar entre os andares. Riscar = levei (sai da lista). */
export function SubirDescer({ onFechar }) {
  const { lista, criar, remover, toast } = useStore()
  const [texto, setTexto] = useState('')
  const [de, setDe] = useState(() => ler('foco.levar.de', 'Garagem'))
  const [para, setPara] = useState(() => ler('foco.levar.para', 'Casa'))
  const itens = lista('levar').filter((x) => !x.feito).sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''))
  const sobe = (a, b) => LUGARES.indexOf(b) > LUGARES.indexOf(a)
  function add(e) {
    e.preventDefault()
    const t = texto.trim()
    if (!t) return
    if (de === para) { toast('Escolha lugares diferentes'); return }
    criar('levar', { texto: t, de, para, dir: sobe(de, para) ? 'subir' : 'descer', feito: false, criadoEm: new Date().toISOString() })
    gravar('foco.levar.de', de); gravar('foco.levar.para', para)
    setTexto('')
  }
  const chips = (valor, set, rotulo) => (
    <div className="sd-lugares"><span className="small muted">{rotulo}</span>
      <div className="chips">{LUGARES.map((l) => <button type="button" key={l} className="chip" aria-pressed={valor === l} onClick={() => set(l)}>{l}</button>)}</div></div>
  )
  const lugaresComItens = [...LUGARES, ''].filter((l) => itens.some((x) => (x.de || '') === l))
  return (
    <Sheet titulo="Subir e descer" onFechar={onFechar} alto>
      <CapaPagina chave="subir" baixa />
      <form className="sd-form" onSubmit={add}>
        {chips(de, setDe, 'Onde está')}
        {chips(para, setPara, 'Para onde vai')}
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="O que levar? Ex.: caixa de tintas" aria-label="O que levar" enterKeyHint="done" />
        <button className="btn pri" type="submit" style={{ justifyContent: 'center' }}>{de === para ? 'Escolha lugares diferentes' : sobe(de, para) ? <><Ico n="up" s={14} /> Subir para {para.toLowerCase()}</> : <><Ico n="down" s={14} /> Descer para {para.toLowerCase()}</>}</button>
      </form>
      {lugaresComItens.map((l) => {
        const ls = itens.filter((x) => (x.de || '') === l)
        return (
          <div key={l || 'sem'} className="sd-grupo">
            <span className="sd-tit">{l ? PREP[l] || l : 'Sem lugar'} <span className="small muted">{ls.length}</span></span>
            <ul className="recados">{ls.map((x) => (
              <li key={x.id} className="recado">
                <button className="rchk" onClick={() => { remover('levar', x.id); toast('“' + x.texto + '” levado') }} aria-label={'Levei: ' + x.texto} />
                <span className="rc-txt" style={{ cursor: 'default' }}><span className="rc-n">{x.texto}</span>
                  <span className="rc-m"><span className={'sd-dir ' + (x.dir || 'subir')}>{x.dir === 'descer' ? '↓' : '↑'} {x.para ? x.para : x.dir === 'descer' ? 'descer' : 'subir'}</span></span></span>
              </li>))}</ul>
          </div>
        )
      })}
      {!itens.length && <p className="small muted" style={{ marginTop: 14 }}>Nada para levar agora.</p>}
    </Sheet>
  )
}
