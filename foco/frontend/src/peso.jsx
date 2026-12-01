// Evolução do peso no ciclo: registrar o peso do dia e ver a linha caminhar até a meta.
// Pesos ficam na config “peso” ({ dias: {data: kg} }); a meta do ciclo fica no próprio ciclo (pesoMeta).
import { useState } from 'react'
import { useStore } from './store'
import { addD, curto, hoje } from './util'
import { Ico } from './ui'

const kg = (v) => (v == null ? '' : (Math.round(v * 10) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
const lerKg = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) && v > 20 && v < 400 ? Math.round(v * 10) / 10 : null }
const dias = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000)

export function usePeso() {
  const { um, mudar, criar } = useStore()
  const cfg = um('config', 'peso')
  const reg = (cfg && cfg.dias) || {}
  const salvar = (novo) => (cfg ? mudar('config', 'peso', { dias: novo }) : criar('config', { id: 'peso', dias: novo }))
  return { reg, registrar: (data, v) => salvar({ ...reg, [data]: v }), apagar: (data) => { const n = { ...reg }; delete n[data]; salvar(n) } }
}

/** Cartão do Ciclo: peso atual, quanto falta para a meta, campo do peso de hoje e o gráfico do ciclo. */
export function PesoCiclo({ ciclo, fim }) {
  const { mudar } = useStore()
  const P = usePeso()
  const h = hoje()
  const [valor, setValor] = useState('')
  const [dataNova, setDataNova] = useState(h)
  const [adicionando, setAdicionando] = useState(false)
  const [metaEd, setMetaEd] = useState(false)
  const [metaTxt, setMetaTxt] = useState(ciclo.pesoMeta ? kg(ciclo.pesoMeta) : '')
  const [sel, setSel] = useState(null)
  const [verLista, setVerLista] = useState(false)
  const meta = ciclo.pesoMeta || null
  const pts = Object.entries(P.reg).filter(([d]) => d >= ciclo.inicio && d <= fim).sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ d, v }))
  const ult = pts[pts.length - 1], pri = pts[0]
  const variacao = ult && pri && ult.d !== pri.d ? ult.v - pri.v : null
  const falta = ult && meta ? ult.v - meta : null
  // Ritmo: o que falta dividido pelas semanas que ainda restam no ciclo.
  const semRestam = Math.max(1, dias(h > ciclo.inicio ? h : ciclo.inicio, fim) / 7)
  const porSemana = falta != null && falta > 0 ? falta / semRestam : null

  function registrar(e) {
    e.preventDefault()
    const v = lerKg(valor)
    if (v == null) return
    P.registrar(dataNova || h, v)
    setValor(''); setDataNova(h); setAdicionando(false)
  }
  function salvarMeta(e) {
    e.preventDefault()
    const v = lerKg(metaTxt)
    mudar('ciclo', ciclo.id, { pesoMeta: v })
    setMetaEd(false)
  }

  // Gráfico: x = dias do ciclo; y = kg (meta incluída na escala).
  const W = 340, H = 170, ml = 34, mr = 12, mt = 12, mb = 24
  const total = Math.max(1, dias(ciclo.inicio, fim))
  const valores = [...pts.map((p) => p.v), ...(meta ? [meta] : [])]
  const lo = valores.length ? Math.floor(Math.min(...valores) - 0.5) : 70
  const hi = valores.length ? Math.ceil(Math.max(...valores) + 0.5) : 80
  const x = (d) => ml + (dias(ciclo.inicio, d) / total) * (W - ml - mr)
  const y = (v) => mt + ((hi - v) / Math.max(1, hi - lo)) * (H - mt - mb)
  const passoY = hi - lo > 8 ? 2 : 1
  const linhasY = []; for (let v = lo; v <= hi; v += passoY) linhasY.push(v)
  const semanas = []; for (let i = 0; dias(ciclo.inicio, addD(ciclo.inicio, i * 7)) <= total; i++) semanas.push(addD(ciclo.inicio, i * 7))
  const caminho = pts.map((p, i) => (i ? 'L' : 'M') + x(p.d).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ')
  const ativo = sel != null ? pts[sel] : null

  return (
    <div className="card peso">
      <div className="peso-cab">
        <div><span className="eyebrow peso-eb">Peso agora<button className="iconbtn peso-mais" onClick={() => setAdicionando(!adicionando)} aria-label="Registrar um peso" title="Registrar peso"><Ico n="plus" s={14} /></button></span><b className="num peso-v">{ult ? kg(ult.v) : '—'}<small> kg</small></b></div>
        <div className="peso-info">
          {variacao != null && <span>{variacao <= 0 ? '−' : '+'}{kg(Math.abs(variacao))} kg desde {curto(pri.d)}</span>}
          {metaEd
            ? <form className="peso-meta-f" onSubmit={salvarMeta}><input type="text" inputMode="decimal" autoFocus value={metaTxt} onChange={(e) => setMetaTxt(e.target.value)} placeholder="76" aria-label="Meta de peso do ciclo (kg)" /><button className="btn sm pri" type="submit">ok</button></form>
            : <button className="tlink small" onClick={() => setMetaEd(true)}>{meta ? `meta ${kg(meta)} kg${falta != null ? (falta > 0 ? ` · faltam ${kg(falta)}` : ' · alcançada ✓') : ''}` : 'definir a meta do ciclo'}</button>}
          {porSemana != null && <span className="peso-ritmo">≈ {kg(porSemana)} kg por semana até {curto(fim)}</span>}
        </div>
      </div>

      {adicionando && (
        <form className="peso-hoje" onSubmit={registrar}>
          <input type="date" value={dataNova} max={h} onChange={(e) => setDataNova(e.target.value)} aria-label="Dia do peso" />
          <input type="text" inputMode="decimal" autoFocus value={valor} onChange={(e) => setValor(e.target.value)} placeholder="80,5" aria-label="Peso em kg" />
          <span className="small muted">kg</span>
          <button className="btn sm pri" type="submit">Salvar</button>
        </form>
      )}

      {pts.length > 0 ? (
        <div className="peso-graf">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Peso no ciclo: de ${kg(pri.v)} kg em ${curto(pri.d)} para ${kg(ult.v)} kg em ${curto(ult.d)}${meta ? `; meta ${kg(meta)} kg` : ''}`} onMouseLeave={() => setSel(null)}>
            {linhasY.map((v) => <g key={v}><line x1={ml} x2={W - mr} y1={y(v)} y2={y(v)} className="pg-grade" /><text x={ml - 6} y={y(v) + 3.5} className="pg-eixo" textAnchor="end">{v}</text></g>)}
            {semanas.map((s, i) => <text key={s} x={x(s)} y={H - 6} className="pg-eixo" textAnchor={i === 0 ? 'start' : 'middle'}>S{i + 1}</text>)}
            {meta && <g><line x1={ml} x2={W - mr} y1={y(meta)} y2={y(meta)} className="pg-meta" /><text x={ml + 4} y={y(meta) - 5} className="pg-eixo" textAnchor="start">meta {kg(meta)}</text></g>}
            {h >= ciclo.inicio && h <= fim && <line x1={x(h)} x2={x(h)} y1={mt} y2={H - mb} className="pg-hoje" />}
            {meta && ult && falta > 0 && <line x1={x(ult.d)} y1={y(ult.v)} x2={x(fim)} y2={y(meta)} className="pg-ritmo" />}
            {pts.length > 1 && <path d={caminho} className="pg-linha" />}
            {pts.map((p, i) => <circle key={p.d} cx={x(p.d)} cy={y(p.v)} r={sel === i ? 5.5 : 4} className="pg-ponto" />)}
            {/* Áreas de toque maiores que os pontos */}
            {pts.map((p, i) => <rect key={'t' + p.d} x={x(p.d) - 10} y={mt} width={20} height={H - mt - mb} fill="transparent" onMouseEnter={() => setSel(i)} onClick={() => setSel(sel === i ? null : i)} />)}
          </svg>
          {ativo && <div className="pg-dica" style={{ left: `${(x(ativo.d) / W) * 100}%`, top: `${(y(ativo.v) / H) * 100}%` }}><b>{kg(ativo.v)} kg</b><span>{curto(ativo.d)}</span></div>}
        </div>
      ) : <p className="small muted" style={{ margin: '4px 0 0' }}>Registre o peso de hoje para começar a linha do ciclo.</p>}

      {pts.length > 0 && <button className="peso-ver" onClick={() => setVerLista(!verLista)}>{verLista ? 'esconder os registros' : `ver os registros (${pts.length})`}</button>}
      {verLista && (
        <ul className="peso-lista">
          {[...pts].reverse().map((p) => <li key={p.d}><span>{curto(p.d)}</span><b className="num">{kg(p.v)} kg</b><button className="tlink small" onClick={() => P.apagar(p.d)} aria-label={'Apagar o peso de ' + curto(p.d)}>apagar</button></li>)}
        </ul>
      )}
    </div>
  )
}
