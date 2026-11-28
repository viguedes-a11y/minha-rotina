import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, DSEM3, MESES, addD, curto, dt, hoje, iso, porOrdem, segunda } from '../util'
import { Confirmar, Head, Ico, Seg, Sheet } from '../ui'

const ROT = ['não feito', 'parcial', 'feito']

export default function Habitos({ onMapa }) {
  const { lista, criar, mudar, remover, lote } = useStore()
  const habitos = lista('habito').filter((h) => h.ativo !== false).sort(porOrdem)
  const [selId, setSel] = useState(null)
  const [modo, setModo] = useState('mes')
  const [form, setForm] = useState(null)
  const [conf, setConf] = useState(false)
  const h = habitos.find((x) => x.id === selId) || habitos[0]
  const regs = {}
  for (const r of lista('registro_habito')) regs[r.habitoId + '|' + r.data] = r.valor || 0
  const val = (hid, d) => regs[hid + '|' + d] || 0
  const ano = new Date().getFullYear()

  function ciclar(hid, d) {
    if (d > hoje()) return
    const v = (val(hid, d) + 1) % 3
    const id = hid + '_' + d
    if (v === 0) remover('registro_habito', id)
    else criar('registro_habito', { id, habitoId: hid, data: d, valor: v })
  }

  if (!h) {
    return (
      <>
        <Head eyebrow="Hábitos" titulo="Hábitos" q="O que cultivo todos os dias" onMapa={onMapa} />
        <div className="vazio">Nenhum hábito ainda.<button className="btn sm pri" onClick={() => setForm({})}><Ico n="plus" /> Criar hábito</button></div>
        {form && <FormHabito h={form} onFechar={() => setForm(null)} />}
      </>
    )
  }
  const cls = (d) => { if (d > hoje()) return 'fut'; const v = val(h.id, d); return (v ? 'v' + v : '') + (d === hoje() ? ' hoje' : '') + ' clicavel' }
  let feitos = 0, total = 0
  for (let d = `${ano}-01-01`; d <= hoje() && d.startsWith(String(ano)); d = addD(d, 1)) { total++; if (val(h.id, d) === 2) feitos++ }
  let seq = 0, d = hoje(); if (val(h.id, d) !== 2) d = addD(d, -1); while (val(h.id, d) === 2) { seq++; d = addD(d, -1) }
  const seg = segunda(hoje())
  const mes = new Date().getMonth()

  return (
    <>
      <Head eyebrow={'Área: ' + (AREAS[h.area] || '')} titulo="Hábitos" q="O que cultivo todos os dias" onMapa={onMapa}
        botoes={<button className="rbtn" onClick={() => setForm({})} aria-label="Novo hábito" title="Novo hábito"><Ico n="plus" /></button>} />

      <h2 className="sec">Esta semana</h2>
      <div className="listcard habtab">
        <div className="hrow hhead"><span>Hábito</span>{Array.from({ length: 7 }, (_, i) => <span key={i} className="c">{DSEM3[dt(addD(seg, i)).getDay()][0]}</span>)}</div>
        {habitos.map((x) => (
          <div key={x.id} className={`hrow a-${x.area}`}>
            <button className="tlink" onClick={() => setSel(x.id)} style={{ fontWeight: x.id === h.id ? 600 : 400 }}>{x.nome}</button>
            {Array.from({ length: 7 }, (_, i) => { const dd = addD(seg, i); const v = val(x.id, dd); return (
              <button key={i} className={`hchk v${v} ${dd > hoje() ? 'fut' : ''}`} onClick={() => ciclar(x.id, dd)} disabled={dd > hoje()} aria-label={`${x.nome}, ${curto(dd)}: ${ROT[v]}`}>{v === 2 && <Ico n="check" s={11} />}{v === 1 && '½'}</button>) })}
          </div>
        ))}
      </div>

      <div className="toolbar" style={{ marginTop: 22, justifyContent: 'space-between' }}>
        <div className="chips">{habitos.map((x) => <button key={x.id} className={`chip a-${x.area}`} aria-pressed={x.id === h.id} onClick={() => setSel(x.id)}><i className="dot" />{x.nome}</button>)}</div>
        <Seg itens={[['mes', 'Mês'], ['ano', 'Ano']]} valor={modo} onChange={setModo} />
      </div>
      <div className={`card a-${h.area}`}>
        {modo === 'ano' ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}><h3>{ano}</h3><span className="small muted">um quadradinho por dia · toque para marcar</span></div>
            <div className="yp"><span />{'JFMAMJJASOND'.split('').map((c, i) => <span key={i} className="ml">{c}</span>)}
              {Array.from({ length: 31 }, (_, di) => [
                <span key={'l' + di} className="dl">{(di + 1) % 5 === 1 || di === 30 ? di + 1 : ''}</span>,
                ...Array.from({ length: 12 }, (_, m) => {
                  if (di + 1 > new Date(ano, m + 1, 0).getDate()) return <span key={m} className="px none" />
                  const s = iso(new Date(ano, m, di + 1, 12))
                  return <span key={m} className={`px ${cls(s)}`} title={curto(s)} onClick={() => ciclar(h.id, s)} />
                }),
              ])}
            </div>
          </>
        ) : (
          <>
            <h3 style={{ marginBottom: 10 }}>{MESES[mes][0].toUpperCase() + MESES[mes].slice(1)} {ano}</h3>
            <div className="mpx">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((w, i) => <span key={i} className="small muted" style={{ textAlign: 'center' }}>{w}</span>)}
              {Array.from({ length: (new Date(ano, mes, 1).getDay() + 6) % 7 }, (_, i) => <span key={'o' + i} />)}
              {Array.from({ length: new Date(ano, mes + 1, 0).getDate() }, (_, i) => { const s = iso(new Date(ano, mes, i + 1, 12)); return <button key={s} className={`px ${cls(s)}`} onClick={() => ciclar(h.id, s)} aria-label={`${curto(s)}: ${ROT[val(h.id, s)]}`}>{i + 1}</button> })}
            </div>
          </>
        )}
        <div className="legend" style={{ marginTop: 14 }}><span><i style={{ background: 'var(--c)' }} />Feito</span><span><i style={{ background: 'color-mix(in srgb,var(--c) 45%,var(--surface-2))' }} />Parcial</span><span><i style={{ background: 'var(--surface-2)' }} />Não feito</span></div>
      </div>
      <div className="card stats" style={{ marginTop: 12 }}>
        <div><b className="num">{feitos}</b><span>dias feitos em {ano}</span></div>
        <div><b className="num">{total ? Math.round((feitos / total) * 100) : 0}%</b><span>consistência</span></div>
        <div><b className="num">{seq}</b><span>sequência atual</span></div>
      </div>
      <div className="row-actions" style={{ marginTop: 14 }}>
        <button className="btn sm" onClick={() => setForm(h)}><Ico n="pen" /> Editar “{h.nome}”</button>
        <button className="btn sm danger" onClick={() => setConf(true)}><Ico n="trash" /> Arquivar</button>
      </div>
      {form && <FormHabito h={form} onFechar={() => setForm(null)} />}
      {conf && <Confirmar texto={`Arquivar “${h.nome}”? O histórico fica guardado.`} sim="Arquivar" onSim={() => { mudar('habito', h.id, { ativo: false }); setConf(false); setSel(null) }} onNao={() => setConf(false)} />}
    </>
  )
}

function FormHabito({ h, onFechar }) {
  const { criar, mudar, lista } = useStore()
  const [nome, setNome] = useState(h.nome || '')
  const [area, setArea] = useState(h.area || 'saude')
  function salvar() {
    if (!nome.trim()) return
    if (h.id) mudar('habito', h.id, { nome: nome.trim(), area })
    else criar('habito', { nome: nome.trim(), area, ativo: true, ordem: lista('habito').length })
    onFechar()
  }
  return (
    <Sheet titulo={h.id ? 'Editar hábito' : 'Novo hábito'} onFechar={onFechar}>
      <div className="field"><label htmlFor="fh-n">Nome</label><input type="text" id="fh-n" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Meditar 10 min" autoFocus /></div>
      <div className="field"><label>Área</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={area === k} onClick={() => setArea(k)}><i className="dot" />{l}</button>)}</div></div>
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>Salvar</button></div>
    </Sheet>
  )
}
