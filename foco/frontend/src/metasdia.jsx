// Metas do dia: o que quero alcançar em cada dia (não são tarefas). Planejadas na Semana,
// aparecem no alto de Hoje para ticar se cumpri. Ficam na config “metas-dia” ({ dias: {data: [{t, f}]} }).
import { useState } from 'react'
import { useStore } from './store'
import { Ico } from './ui'

export function useMetasDia() {
  const { um, mudar, criar } = useStore()
  const cfg = um('config', 'metas-dia')
  const dias = (cfg && cfg.dias) || {}
  const salvar = (data, l) => (cfg ? mudar('config', 'metas-dia', { dias: { ...dias, [data]: l } }) : criar('config', { id: 'metas-dia', dias: { [data]: l } }))
  return { de: (data) => dias[data] || [], salvar }
}

/** Lista editável: ticar, tocar no texto para mudar (vazio apaga) e “+ meta do dia”. */
export function MetasDoDia({ data, titulo, rotulo, compacto }) {
  const M = useMetasDia()
  const metas = M.de(data)
  const [nova, setNova] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [editando, setEditando] = useState(-1)
  const [texto, setTexto] = useState('')
  const salvar = (l) => M.salvar(data, l)
  function add(e) {
    e.preventDefault()
    const t = nova.trim()
    if (!t) return
    salvar([...metas, { t, f: false }])
    setNova('')
  }
  const sair = () => { if (!nova.trim()) setAdicionando(false) }
  function fimEdicao(i) {
    const t = texto.trim()
    salvar(t ? metas.map((x, j) => (j === i ? { ...x, t } : x)) : metas.filter((_, j) => j !== i))
    setEditando(-1)
  }
  const feitas = metas.filter((x) => x.f).length
  return (
    <div className={'metas-dia' + (compacto ? ' compacto' : '')}>
      <div className="metas-dia-cab">
        {rotulo || <span className="eyebrow">{titulo}</span>}
        {metas.length > 0 && <span className="small muted metas-dia-n">{feitas} de {metas.length}</span>}
        <button className="iconbtn metas-dia-mais" onClick={() => setAdicionando(true)} aria-label={'Nova meta do dia ' + data} title="Nova meta"><Ico n="plus" s={14} /></button>
      </div>
      {metas.map((x, i) => (
        <div key={i} className={'metas-dia-l' + (x.f ? ' feita' : '')}>
          <button className={'pm-chk' + (x.f ? ' on' : '')} onClick={() => salvar(metas.map((y, j) => (j === i ? { ...y, f: !y.f } : y)))} aria-label={(x.f ? 'Desmarcar: ' : 'Cumpri: ') + x.t}>{x.f && <Ico n="check" s={11} />}</button>
          {editando === i
            ? <input type="text" autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={() => fimEdicao(i)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} aria-label="Mudar a meta (vazio apaga)" />
            : <button className="metas-dia-t" onClick={() => { setEditando(i); setTexto(x.t) }}>{x.t}</button>}
        </div>
      ))}
      {adicionando && <form className="metas-dia-nova" onSubmit={add}>
        <input type="text" autoFocus value={nova} onChange={(e) => setNova(e.target.value)} onBlur={sair} placeholder="Escreva a meta e toque em Enter" aria-label={'Texto da nova meta do dia ' + data} />
      </form>}
    </div>
  )
}
