// Tema de cada semana: uma foto e 3 metas (o que quero realizar nesta semana).
// Fica na config “temas-semana” ({ fotos: {segunda: url}, metas: {segunda: [{t, f}]} }) e aparece
// na Semana (abaixo da foto) e no Ciclo (lista das semanas): editar em um lugar muda no outro.
import { useState } from 'react'
import { useStore } from './store'
import { FotoBotao, Ico, Img, Sheet } from './ui'

export function useTemaSemana() {
  const { um, mudar, criar } = useStore()
  const cfg = um('config', 'temas-semana')
  const fotos = (cfg && cfg.fotos) || {}
  const metas = (cfg && cfg.metas) || {}
  const salvar = (dados) => (cfg ? mudar('config', 'temas-semana', dados) : criar('config', { id: 'temas-semana', fotos: {}, metas: {}, ...dados }))
  return {
    // Semana sem foto usa a da semana anterior mais próxima.
    fotoDe: (seg) => fotos[seg] || Object.keys(fotos).filter((k) => k < seg).sort().map((k) => fotos[k]).pop() || '',
    metasDe: (seg) => metas[seg] || [],
    salvarFoto: (seg, u) => salvar({ fotos: { ...fotos, [seg]: u } }),
    salvarMetas: (seg, l) => salvar({ metas: { ...metas, [seg]: l } }),
  }
}

/** As 3 metas da semana, logo abaixo da foto (tocar no círculo marca como alcançada). */
export function MetasSemana({ metas, onMudar, onEditar, semTitulo, vazio = '✎ O que quero realizar nesta semana? Escrever 3 metas' }) {
  const cheias = metas.filter((x) => x && x.t)
  if (!cheias.length) return <button className="tlink small metas-sem-vazio" onClick={onEditar}>{vazio}</button>
  return (
    <div className="metas-sem">
      {!semTitulo && <span className="eyebrow">Metas da semana</span>}
      {metas.map((x, i) => x && x.t ? (
        <div key={i} className={'metas-sem-l' + (x.f ? ' feita' : '')}>
          <button className={'pm-chk' + (x.f ? ' on' : '')} onClick={() => onMudar(metas.map((y, j) => (j === i ? { ...y, f: !y.f } : y)))} aria-label={(x.f ? 'Desmarcar: ' : 'Alcancei: ') + x.t}>{x.f && <Ico n="check" s={11} />}</button>
          <span>{x.t}</span>
        </div>) : null)}
    </div>
  )
}

/** Lápis da foto da semana: trocar a foto e escrever as 3 metas. */
export function EditarSemana({ titulo, foto, metas, onFoto, onMetas, onFechar }) {
  const [l, setL] = useState(() => [0, 1, 2].map((i) => ({ t: (metas[i] && metas[i].t) || '', f: !!(metas[i] && metas[i].f) })))
  const set = (i, t) => setL((x) => x.map((y, j) => (j === i ? { ...y, t } : y)))
  return (
    <Sheet titulo={titulo} onFechar={onFechar}>
      <div className="field"><label>Foto da semana</label><div className="inline">{foto && <Img src={foto} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} />}<FotoBotao onFoto={onFoto} rotulo="Trocar foto" estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="field"><label>O que quero realizar nesta semana?</label>
        {l.map((x, i) => <input key={i} type="text" value={x.t} onChange={(e) => set(i, e.target.value)} placeholder={'Meta ' + (i + 1)} aria-label={'Meta ' + (i + 1) + ' da semana'} style={{ marginBottom: 8 }} />)}</div>
      <div className="navrow"><button className="btn" onClick={onFechar}>Cancelar</button><button className="btn pri" onClick={() => { onMetas(l.map((x) => ({ ...x, t: x.t.trim() }))); onFechar() }}>Salvar</button></div>
    </Sheet>
  )
}

