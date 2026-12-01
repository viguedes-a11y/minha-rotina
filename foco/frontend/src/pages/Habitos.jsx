// Hábitos: dias planejados na semana, projeto ligado (opcional), painel do ano em pixels
// e a visão de cada hábito. Registros: “habito” e “registro_habito” (valor 1 = parcial, 2 = feito).
import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, DSEM3, MESES, addD, curto, dt, hoje, idsDoProjeto, iso, porOrdem, segunda } from '../util'
import { Confirmar, Head, Ico, OpcoesProjeto, Seg, Sheet, corVars, nomeCurto } from '../ui'

const ROT = ['não feito', 'parcial', 'feito']
const ORDEM = [1, 2, 3, 4, 5, 6, 0]
const NOMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** O hábito está planejado neste dia? (sem `dias` = todos os dias) */
export const planejadoEm = (h, data) => !Array.isArray(h.dias) || !h.dias.length || h.dias.includes(dt(data).getDay())
export const diasTexto = (h) => (!Array.isArray(h.dias) || !h.dias.length || h.dias.length === 7 ? 'todo dia'
  : [1, 2, 3, 4, 5].every((d) => h.dias.includes(d)) && h.dias.length === 5 ? 'seg a sex' : ORDEM.filter((d) => h.dias.includes(d)).map((d) => NOMES[d]).join(', '))

/** Registros e ações comuns. */
export const ehContagem = (h) => h && h.tipo === 'contagem'
export const metaDe = (h) => Math.max(1, +h.meta || 10)
/** Nível (0–4) de um dia num hábito de contagem: mais forte = mais perto da meta. */
export const nivelQtd = (n, meta) => (!n ? 0 : n >= meta ? 4 : n / meta > 0.66 ? 3 : n / meta > 0.33 ? 2 : 1)

export function useHabitos() {
  const { lista, um, criar, remover } = useStore()
  const regs = {}, qts = {}
  for (const r of lista('registro_habito')) { regs[r.habitoId + '|' + r.data] = r.valor || 0; if (r.qtd != null) qts[r.habitoId + '|' + r.data] = +r.qtd || 0 }
  const val = (hid, d) => regs[hid + '|' + d] || 0
  const qtd = (h, d) => { const k = h.id + '|' + d; return k in qts ? qts[k] : val(h.id, d) === 2 ? metaDe(h) : val(h.id, d) }
  /** Hábito de contagem: guarda a quantidade (e o valor 1/2 para o painel geral). */
  function setQtd(h, d, n) {
    if (d > hoje()) return
    const meta = metaDe(h)
    const q = Math.max(0, Math.min(meta * 2, n))
    const id = h.id + '_' + d
    if (!q) remover('registro_habito', id)
    else criar('registro_habito', { id, habitoId: h.id, data: d, valor: q >= meta ? 2 : 1, qtd: q })
  }
  function ciclar(hid, d) {
    if (d > hoje()) return
    const h = lista('habito').find((x) => x.id === hid)
    if (ehContagem(h)) { const n = qtd(h, d); setQtd(h, d, n >= metaDe(h) ? 0 : n + 1); return }
    const v = (val(hid, d) + 1) % 3
    const id = hid + '_' + d
    if (v === 0) remover('registro_habito', id)
    else criar('registro_habito', { id, habitoId: hid, data: d, valor: v })
  }
  const cor = (h) => { const p = h.projetoId ? um('projeto', h.projetoId) : null; return p && p.cor ? corVars(p.cor) : undefined }
  return { val, qtd, setQtd, ciclar, cor }
}

/** Barra de copinhos (ou outra contagem): toque no copo para marcar até ele. */
export function Copos({ h, data }) {
  const { qtd, setQtd } = useHabitos()
  const n = qtd(h, data)
  const meta = metaDe(h)
  return (
    <div className="copos" role="group" aria-label={`${h.nome}: ${n} de ${meta} ${h.unidade || 'copos'}`}>
      {Array.from({ length: meta }, (_, i) => (
        <button key={i} type="button" className={'copo' + (i < n ? ' on' : '')} onClick={() => setQtd(h, data, i + 1 === n ? i : i + 1)} aria-label={`${i + 1} ${h.unidade || 'copos'}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 3.5h13l-1.6 16.2a1.5 1.5 0 0 1-1.5 1.3H8.6a1.5 1.5 0 0 1-1.5-1.3z" /><path className="agua-nivel" d="M6.3 9h11.4l-1.1 10.7a1 1 0 0 1-1 .8H8.4a1 1 0 0 1-1-.8z" /></svg>
        </button>))}
      <span className="copos-n num">{n}/{meta}</span>
    </div>
  )
}

/** Linha da semana de um hábito (usada na página e no projeto). */
export function SemanaHabito({ h, onAbrir, destaque }) {
  const { um } = useStore()
  const { val, qtd, ciclar, cor } = useHabitos()
  const seg = segunda(hoje())
  const p = h.projetoId ? um('projeto', h.projetoId) : null
  return (
    <div className={`hrow a-${h.area || 'neutro'}`} style={cor(h)}>
      <button className="tlink hnome" onClick={() => onAbrir && onAbrir(h)} style={{ fontWeight: destaque ? 600 : 400 }}>
        <span>{h.nome}</span><span className="small muted">{diasTexto(h)}{p ? ' · ' + nomeCurto(p) : ''}</span></button>
      {ehContagem(h) ? Array.from({ length: 7 }, (_, i) => { const dd = addD(seg, i); const n = qtd(h, dd); return (
        <button key={i} className={`hchk agua a${nivelQtd(n, metaDe(h))} ${dd > hoje() ? 'fut' : ''}`} onClick={() => ciclar(h.id, dd)} disabled={dd > hoje()}
          aria-label={`${h.nome}, ${curto(dd)}: ${n} de ${metaDe(h)}`}>{n || ''}</button>) }) : Array.from({ length: 7 }, (_, i) => { const dd = addD(seg, i); const v = val(h.id, dd); const plan = planejadoEm(h, dd); return (
        <button key={i} className={`hchk v${v} ${dd > hoje() ? 'fut' : ''} ${plan ? '' : 'off'}`} onClick={() => ciclar(h.id, dd)} disabled={dd > hoje()}
          aria-label={`${h.nome}, ${curto(dd)}${plan ? '' : ' (não planejado)'}: ${ROT[v]}`}>{v === 2 && <Ico n="check" s={11} />}{v === 1 && '½'}</button>) })}
    </div>
  )
}

export function CabecalhoSemana() {
  const seg = segunda(hoje())
  return <div className="hrow hhead"><span>Hábito</span>{Array.from({ length: 7 }, (_, i) => <span key={i} className="c">{DSEM3[dt(addD(seg, i)).getDay()][0]}</span>)}</div>
}

export default function Habitos({ onMapa }) {
  const { lista, mudar, um, criar } = useStore()
  const { val, qtd, ciclar, cor } = useHabitos()
  const habitos = lista('habito').filter((h) => h.ativo !== false).sort(porOrdem)
  const [aba, setAba] = useState('painel')
  const [selId, setSel] = useState(null)
  const [modo, setModo] = useState('mes')
  const [form, setForm] = useState(null)
  const [conf, setConf] = useState(false)
  const h = habitos.find((x) => x.id === selId) || habitos[0]
  const ano = new Date().getFullYear()
  const mes = new Date().getMonth()

  if (!h) {
    return (
      <>
        <Head eyebrow="Hábitos" titulo="Hábitos" q="O que cultivo para chegar lá" onMapa={onMapa} />
        <div className="vazio">Nenhum hábito ainda.<button className="btn sm pri" onClick={() => setForm({})}><Ico n="plus" /> Criar hábito</button></div>
        {form && <FormHabito h={form} onFechar={() => setForm(null)} />}
      </>
    )
  }

  // Primeiro dia do hábito: o mais antigo entre a criação e o primeiro registro.
  const regsTodos = lista('registro_habito')
  const inicioDe = (x) => { const r = regsTodos.filter((y) => y.habitoId === x.id).map((y) => y.data).sort()[0]; const c = x.criadoEm ? x.criadoEm.slice(0, 10) : ''; return [r, c].filter(Boolean).sort()[0] || hoje() }
  // Painel: cada dia mostra quanto dos hábitos planejados foi feito.
  const nivelDia = (d) => {
    if (d > hoje()) return 'fut'
    const plan = habitos.filter((x) => planejadoEm(x, d) && inicioDe(x) <= d)
    if (!plan.length) return habitos.some((x) => inicioDe(x) <= d) ? '' : 'fut'
    const pts = plan.reduce((n, x) => n + val(x.id, d), 0) / (plan.length * 2)
    return (pts >= 1 ? 'v2' : pts >= 0.5 ? 'v1' : pts > 0 ? 'v0' : '') + (d === hoje() ? ' hoje' : '')
  }
  const resumo = (x) => {
    let plan = 0, feitos = 0
    const ini = [addD(hoje(), -29), inicioDe(x)].sort().pop()
    for (let d = ini; d <= hoje(); d = addD(d, 1)) if (planejadoEm(x, d)) { plan++; if (val(x.id, d) === 2) feitos++ }
    let seq = 0, d = hoje()
    if (val(x.id, d) !== 2) d = addD(d, -1)
    for (let n = 0; n < 400; n++) { if (!planejadoEm(x, d)) { d = addD(d, -1); continue } if (val(x.id, d) !== 2) break; seq++; d = addD(d, -1) }
    return { pct: plan ? Math.round((feitos / plan) * 100) : 0, feitos, plan, seq }
  }
  const agua = habitos.find(ehContagem)
  const clsQtd = (x) => (d) => (d > hoje() ? 'fut' : `agua a${nivelQtd(qtd(x, d), metaDe(x))}` + (d === hoje() ? ' hoje' : '') + ' clicavel')
  const cls = (d) => { if (ehContagem(h)) return clsQtd(h)(d); if (d > hoje()) return 'fut'; const v = val(h.id, d); return (v ? 'v' + v : '') + (planejadoEm(h, d) ? '' : ' off') + (d === hoje() ? ' hoje' : '') + ' clicavel' }
  let feitosAno = 0, planAno = 0
  for (let d = [`${ano}-01-01`, inicioDe(h)].sort().pop(); d <= hoje() && d.startsWith(String(ano)); d = addD(d, 1)) if (planejadoEm(h, d)) { planAno++; if (val(h.id, d) === 2) feitosAno++ }
  const rh = resumo(h)
  const ph = h.projetoId ? um('projeto', h.projetoId) : null

  const grade = (classe, clique) => (
    <div className="yp"><span />{'JFMAMJJASOND'.split('').map((c, i) => <span key={i} className="ml">{c}</span>)}
      {Array.from({ length: 31 }, (_, di) => [
        <span key={'l' + di} className="dl">{(di + 1) % 5 === 1 || di === 30 ? di + 1 : ''}</span>,
        ...Array.from({ length: 12 }, (_, m) => {
          if (di + 1 > new Date(ano, m + 1, 0).getDate()) return <span key={m} className="px none" />
          const s = iso(new Date(ano, m, di + 1, 12))
          return <span key={m} className={`px ${classe(s)}`} title={curto(s)} onClick={clique ? () => clique(s) : undefined} />
        }),
      ])}
    </div>
  )

  return (
    <>
      <Head eyebrow="Hábitos" titulo="Hábitos" q="O que cultivo para chegar lá" onMapa={onMapa}
        botoes={<button className="rbtn" onClick={() => setForm({})} aria-label="Novo hábito" title="Novo hábito"><Ico n="plus" /></button>} />
      <div className="toolbar" style={{ marginTop: -6 }}><Seg itens={[['painel', 'Painel'], ['um', 'Por hábito']]} valor={aba} onChange={setAba} /></div>

      {!agua && (() => { const x = habitos.find((y) => /água|agua/i.test(y.nome)); return (
        <div className="notice" style={{ marginTop: 12 }}><span style={{ fontSize: 22 }}>💧</span><div className="t"><b style={{ fontWeight: 600 }}>Copinhos de água</b><div className="small muted">Marque cada copo do dia numa barra de 10.</div></div>
          <button className="btn sm pri" onClick={() => (x ? mudar('habito', x.id, { tipo: 'contagem', meta: 10, unidade: 'copos' }) : criar('habito', { nome: 'Beber água', tipo: 'contagem', meta: 10, unidade: 'copos', dias: [0, 1, 2, 3, 4, 5, 6], area: 'saude', projetoId: '', ativo: true, ordem: habitos.length, criadoEm: new Date().toISOString() }))}>
            {x ? `Usar em “${x.nome}”` : 'Criar'}</button></div>) })()}
      <h2 className="sec">Esta semana <span className="aux">toque para marcar · ½ = parcial</span></h2>
      <div className="listcard habtab">
        <CabecalhoSemana />
        {habitos.map((x) => <SemanaHabito key={x.id} h={x} destaque={aba === 'um' && x.id === h.id} onAbrir={(y) => { setSel(y.id); setAba('um') }} />)}
      </div>

      {aba === 'painel' ? (
        <>
          <h2>Meu ano <span className="aux">um quadradinho por dia</span></h2>
          <div className="card hab-painel">
            {grade(nivelDia)}
            <div className="legend" style={{ marginTop: 14 }}>
              <span><i style={{ background: 'var(--brand)' }} />Tudo</span>
              <span><i style={{ background: 'color-mix(in srgb,var(--brand) 55%,var(--surface-2))' }} />Metade ou mais</span>
              <span><i style={{ background: 'color-mix(in srgb,var(--brand) 22%,var(--surface-2))' }} />Um pouco</span>
              <span><i style={{ background: 'var(--surface-2)' }} />Nada</span>
            </div>
          </div>
          {agua && <>
            <h2>{agua.nome} <span className="aux">mais forte = mais {agua.unidade || 'copos'}</span></h2>
            <div className="card">
              {grade(clsQtd(agua), (d) => ciclar(agua.id, d))}
              <div className="legend" style={{ marginTop: 14 }}>{[0, 1, 2, 3, 4].map((n) => <span key={n}><i className={`px agua a${n}`} style={{ width: 12, height: 12, display: 'inline-block' }} />{['nada', 'pouco', 'metade', 'quase', 'meta'][n]}</span>)}</div>
            </div>
          </>}
          <h2>Cada hábito <span className="aux">últimos 30 dias</span></h2>
          <div className="hab-cards">
            {habitos.map((x) => { const r = resumo(x); const p = x.projetoId ? um('projeto', x.projetoId) : null; return (
              <button key={x.id} className={`card hab-card a-${x.area || 'neutro'}`} style={cor(x)} onClick={() => { setSel(x.id); setAba('um') }}>
                <span className="hc-n">{x.nome}</span>
                <span className="small muted">{diasTexto(x)}{p ? ' · ' + nomeCurto(p) : ''}</span>
                <span className="hc-bar"><i style={{ width: r.pct + '%' }} /></span>
                <span className="hc-num"><b className="num">{r.pct}%</b> <span className="small muted">{r.feitos} de {r.plan} dias · sequência {r.seq}</span></span>
              </button>) })}
          </div>
        </>
      ) : (
        <>
          <div className="toolbar" style={{ marginTop: 22, justifyContent: 'space-between' }}>
            <div className="chips">{habitos.map((x) => <button key={x.id} className={`chip a-${x.area}`} style={cor(x)} aria-pressed={x.id === h.id} onClick={() => setSel(x.id)}><i className="dot" />{x.nome}</button>)}</div>
            <Seg itens={[['mes', 'Mês'], ['ano', 'Ano']]} valor={modo} onChange={setModo} />
          </div>
          <div className="hab-sel-cab">
            <p className="small muted" style={{ margin: 0 }}>{diasTexto(h)}{ph ? <> · ligado a <a href={'#p-' + ph.id}>{ph.nome}</a></> : ''}</p>
            <button className="iconbtn" onClick={() => setForm(h)} aria-label={'Editar o hábito ' + h.nome} title="Editar hábito"><Ico n="pen" s={14} /></button>
          </div>
          <div className={`card a-${h.area}`} style={cor(h)}>
            {modo === 'ano' ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}><h3>{ano}</h3><span className="small muted">um quadradinho por dia · toque para marcar</span></div>
                {grade(cls, (s) => ciclar(h.id, s))}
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
            <div className="legend" style={{ marginTop: 14 }}><span><i style={{ background: 'var(--c)' }} />Feito</span><span><i style={{ background: 'color-mix(in srgb,var(--c) 45%,var(--surface-2))' }} />Parcial</span><span><i style={{ background: 'var(--surface-2)' }} />Não feito</span><span><i style={{ background: 'transparent', border: '1px dashed var(--line)' }} />Dia não planejado</span></div>
          </div>
          <div className="card stats" style={{ marginTop: 12 }}>
            <div><b className="num">{feitosAno}</b><span>dias feitos em {ano}</span></div>
            <div><b className="num">{planAno ? Math.round((feitosAno / planAno) * 100) : 0}%</b><span>dos dias planejados</span></div>
            <div><b className="num">{rh.seq}</b><span>sequência atual</span></div>
          </div>
          <div className="row-actions" style={{ marginTop: 14 }}>
            <button className="btn sm" onClick={() => setForm(h)}><Ico n="pen" /> Editar “{h.nome}”</button>
            <button className="btn sm danger" onClick={() => setConf(true)}><Ico n="trash" /> Arquivar</button>
          </div>
        </>
      )}
      {form && <FormHabito h={form} onFechar={() => setForm(null)} />}
      {conf && <Confirmar texto={`Arquivar “${h.nome}”? O histórico fica guardado.`} sim="Arquivar" onSim={() => { mudar('habito', h.id, { ativo: false }); setConf(false); setSel(null) }} onNao={() => setConf(false)} />}
    </>
  )
}

/** Criar ou editar um hábito: nome, dias da semana, projeto ligado (opcional) e área. */
export function FormHabito({ h, onFechar }) {
  const { criar, mudar, lista, um } = useStore()
  const [nome, setNome] = useState(h.nome || '')
  const [dias, setDias] = useState(Array.isArray(h.dias) && h.dias.length ? h.dias : [0, 1, 2, 3, 4, 5, 6])
  const [proj, setProj] = useState(h.projetoId || '')
  const [area, setArea] = useState(h.area || (h.projetoId && um('projeto', h.projetoId) ? um('projeto', h.projetoId).area : 'saude'))
  const alterna = (d) => setDias(dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d])
  const [tipo, setTipo] = useState(h.tipo === 'contagem' ? 'contagem' : 'sim')
  const [meta, setMeta] = useState(h.meta || 10)
  const [unidade, setUnidade] = useState(h.unidade || 'copos')
  function salvar() {
    if (!nome.trim() || !dias.length) return
    const p = proj ? um('projeto', proj) : null
    const dados = { nome: nome.trim(), dias: ORDEM.filter((d) => dias.includes(d)), projetoId: proj || '', area: p ? p.area || area : area,
      tipo: tipo === 'contagem' ? 'contagem' : '', meta: tipo === 'contagem' ? Math.max(1, Math.min(20, +meta || 10)) : null, unidade: tipo === 'contagem' ? (unidade.trim() || 'vezes') : '' }
    if (h.id) mudar('habito', h.id, dados)
    else criar('habito', { ...dados, ativo: true, ordem: lista('habito').length, criadoEm: new Date().toISOString() })
    onFechar()
  }
  return (
    <Sheet titulo={h.id ? 'Editar hábito' : 'Novo hábito'} onFechar={onFechar}>
      <div className="field"><label htmlFor="fh-n">Nome</label><input type="text" id="fh-n" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Postar um vídeo, Meditar 10 min" autoFocus /></div>
      <div className="field"><label>Como marcar</label><Seg itens={[['sim', 'Feito / não feito'], ['contagem', 'Contar (copos, páginas…)']]} valor={tipo} onChange={setTipo} />
        {tipo === 'contagem' && <div className="inline" style={{ marginTop: 8 }}>
          <input type="number" min="1" max="20" value={meta} onChange={(e) => setMeta(e.target.value)} aria-label="Meta por dia" style={{ width: 80 }} />
          <input type="text" value={unidade} onChange={(e) => setUnidade(e.target.value)} aria-label="Unidade" placeholder="copos" style={{ width: 120 }} />
          <span className="small muted">por dia</span></div>}</div>
      <div className="field"><label>Em quais dias?</label>
        <div className="chips">{ORDEM.map((d) => <button key={d} type="button" className="chip" aria-pressed={dias.includes(d)} onClick={() => alterna(d)}>{DSEM3[d]}</button>)}</div>
        <div className="row-actions" style={{ marginTop: 6 }}>
          <button type="button" className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => setDias([0, 1, 2, 3, 4, 5, 6])}>todo dia</button>
          <button type="button" className="tlink small" style={{ textDecoration: 'underline' }} onClick={() => setDias([1, 2, 3, 4, 5])}>seg a sex</button>
        </div>
        {!dias.length && <span className="warn">Escolha pelo menos um dia.</span>}</div>
      <div className="field"><label htmlFor="fh-p">Ligado a um projeto? <span className="small muted" style={{ fontWeight: 400 }}>(opcional)</span></label>
        <OpcoesProjeto id="fh-p" valor={proj} onChange={setProj} />
        <span className="sub">Hábitos que fazem o projeto andar mais rápido aparecem também na página dele.</span></div>
      {!proj && <div className="field"><label>Área</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={area === k} onClick={() => setArea(k)}><i className="dot" />{l}</button>)}</div></div>}
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>Salvar</button></div>
    </Sheet>
  )
}

/** Seção de hábitos dentro da página de um projeto. */
export function HabitosDoProjeto({ projetoId }) {
  const { lista } = useStore()
  const [form, setForm] = useState(null)
  const ids = idsDoProjeto(lista('projeto'), projetoId)
  const hs = lista('habito').filter((h) => h.ativo !== false && ids.has(h.projetoId)).sort(porOrdem)
  return (
    <>
      <h2>Hábitos <button className="aux tlink" style={{ textDecoration: 'underline' }} onClick={() => setForm({ projetoId })}>+ hábito</button></h2>
      {hs.length ? <div className="listcard habtab"><CabecalhoSemana />{hs.map((h) => <SemanaHabito key={h.id} h={h} onAbrir={(x) => setForm(x)} />)}</div>
        : <p className="small muted">Que hábito faria este projeto chegar mais rápido? Ex.: “postar um vídeo” em seg, qua e sex.</p>}
      {form && <FormHabito h={form} onFechar={() => setForm(null)} />}
    </>
  )
}
