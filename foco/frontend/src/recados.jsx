// Recados: coisas rápidas que não são de projeto e não precisam de pomodoro
// (marcar consulta, ligar, pagar, comprar algo específico). Registro “recado”.
import { useState } from 'react'
import { useStore } from './store'
import { Confirmar, Fotos, Ico, NovaTarefa, Sheet, VerFoto, Img, SecFoto } from './ui'
import { DSEM3, addD, curto, hoje } from './util'

export const TIPOS_RECADO = [['agendar', 'Ligar / agendar'], ['comprar', 'Comprar'], ['pagar', 'Pagar'], ['resolver', 'Resolver']]
const NOME_TIPO = { agendar: 'Agendar', comprar: 'Comprar', pagar: 'Pagar', resolver: 'Resolver' }
const QUANDO_R = [['sem', 'Sem dia'], ['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['data', 'Escolher dia']]

export function useRecados() {
  const { lista } = useStore()
  const h = hoje()
  const todos = lista('recado')
  const abertos = todos.filter((r) => !r.feito)
  const porData = (a, b) => (a.data || '').localeCompare(b.data || '') || (a.criadoEm || '').localeCompare(b.criadoEm || '')
  return {
    todos,
    abertos,
    atrasados: abertos.filter((r) => r.data && r.data < h).sort(porData),
    deHoje: abertos.filter((r) => r.data === h).sort(porData),
    proximos: abertos.filter((r) => r.data && r.data > h).sort(porData),
    semDia: abertos.filter((r) => !r.data).sort(porData),
    feitos: todos.filter((r) => r.feito).sort((a, b) => (b.feitoEm || '').localeCompare(a.feitoEm || '')),
  }
}

/** Abertos de um dia (no dia de hoje, inclui os atrasados). */
export function recadosDoDia(todos, data) {
  return todos.filter((r) => !r.feito && r.data && (r.data === data || (data === hoje() && r.data < data)))
    .sort((a, b) => (a.data || '').localeCompare(b.data || ''))
}

const dataDe = (quando, data) => (quando === 'hoje' ? hoje() : quando === 'amanha' ? addD(hoje(), 1) : quando === 'data' ? data : '')

/** Formulário de anotar um recado (no +, na página e na caixa de entrada). */
export function FormRecado({ onFeito, padrao = {}, botao = 'Anotar recado', autoFocus = true }) {
  const { criar, toast } = useStore()
  const [texto, setTexto] = useState(padrao.texto || '')
  const [tipo, setTipo] = useState(padrao.tipo || 'resolver')
  const [quando, setQuando] = useState(padrao.quando || 'sem')
  const [data, setData] = useState(padrao.data || hoje())
  const [onde, setOnde] = useState('')
  const [fotos, setFotos] = useState([])
  function salvar(e) {
    e.preventDefault()
    const t = texto.trim()
    if (!t) { toast('Escreva o recado.'); return }
    criar('recado', { texto: t, tipo, data: dataDe(quando, data), onde: tipo === 'comprar' ? onde.trim() : '', notas: padrao.notas || '', fotos, feito: false, criadoEm: new Date().toISOString() })
    setFotos([])
    toast('Recado anotado' + (quando === 'hoje' ? ' para hoje' : quando === 'amanha' ? ' para amanhã' : quando === 'data' ? ' para ' + curto(data) : ''))
    setTexto(''); setOnde('')
    if (onFeito) onFeito()
  }
  return (
    <form onSubmit={salvar}>
      <div className="field"><label htmlFor="rc-t">O que precisa fazer?</label>
        <input type="text" id="rc-t" autoFocus={autoFocus} autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: marcar dentista, comprar presente da Mel" /></div>
      <div className="field"><label>Tipo</label><div className="chips">{TIPOS_RECADO.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{l}</button>)}</div></div>
      {tipo === 'comprar' && <div className="field"><label htmlFor="rc-o">Onde comprar? <span className="small muted" style={{ fontWeight: 400 }}>(opcional)</span></label><input type="text" id="rc-o" value={onde} onChange={(e) => setOnde(e.target.value)} placeholder="Ex.: farmácia, papelaria, internet" /></div>}
      <div className="field"><label>Quando</label><div className="chips">{QUANDO_R.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={quando === k} onClick={() => setQuando(k)}>{l}</button>)}</div>
        {quando === 'data' && <input type="date" value={data} onChange={(e) => setData(e.target.value)} style={{ marginTop: 8, maxWidth: 200 }} aria-label="Dia do recado" />}</div>
      <div className="field"><label>Foto <span className="small muted" style={{ fontWeight: 400 }}>(ex.: QR code da devolução)</span></label><Fotos lista={fotos} onChange={setFotos} /></div>
      <div className="navrow"><span /><button className="btn pri" type="submit"><Ico n="plus" /> {botao}</button></div>
    </form>
  )
}

const rotuloData = (d) => {
  if (!d) return ''
  const h = hoje()
  if (d < h) return 'atrasado · ' + curto(d)
  if (d === h) return 'hoje'
  if (d === addD(h, 1)) return 'amanhã'
  return DSEM3[new Date(d + 'T12:00').getDay()].toLowerCase() + ' ' + curto(d)
}

export function LinhaRecado({ r, onAbrir, semData }) {
  const { mudar, toast } = useStore()
  const [ver, setVer] = useState(null)
  const alternar = () => { mudar('recado', r.id, r.feito ? { feito: false, feitoEm: '' } : { feito: true, feitoEm: new Date().toISOString() }); if (!r.feito) toast('“' + r.texto + '” feito · fica em Recados › feitos') }
  return (
    <li className={'recado' + (r.feito ? ' feito' : '')}>
      <button className={`rchk ${r.feito ? 'v2' : ''}`} onClick={alternar} aria-label={(r.feito ? 'Reabrir: ' : 'Feito: ') + r.texto}>{r.feito && <Ico n="check" s={11} />}</button>
      <button className="rc-txt" onClick={() => onAbrir && onAbrir(r)}>
        <span className="rc-n">{r.texto}</span>
        <span className="rc-m"><span className={'rc-tipo ' + (r.tipo || 'resolver')}>{NOME_TIPO[r.tipo] || 'Resolver'}</span>{r.onde ? <span>{r.onde}</span> : null}{!semData && r.data ? <span className={r.data < hoje() && !r.feito ? 'rc-atraso' : ''}>{rotuloData(r.data)}</span> : null}</span>
      </button>
      {(r.fotos || []).length > 0 && <button className="foto-rapida" onClick={() => setVer(r.fotos[0])} aria-label="Ver a foto do recado"><Img src={r.fotos[0]} /></button>}
      {ver && <VerFoto src={ver} onFechar={() => setVer(null)} />}
    </li>
  )
}

export function EditarRecado({ r, onFechar }) {
  const { mudar, remover } = useStore()
  const [f, setF] = useState({ texto: r.texto || '', tipo: r.tipo || 'resolver', data: r.data || '', onde: r.onde || '', notas: r.notas || '', fotos: r.fotos || [] })
  const [conf, setConf] = useState(false)
  const [virar, setVirar] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  if (virar) return <NovaTarefa onFechar={() => { setVirar(false); onFechar() }} padrao={{ titulo: f.texto.trim() || r.texto, descricao: f.notas || '', fotos: f.fotos || [], quando: f.data ? 'data' : 'planejar', data: f.data || undefined, aoCriar: () => remover('recado', r.id) }} />
  if (conf) return <Confirmar texto={`Excluir o recado “${r.texto}”?`} onSim={() => { remover('recado', r.id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo="Anotação" onFechar={onFechar}>
      <div className="field"><label htmlFor="er-t">O que precisa fazer?</label><input type="text" id="er-t" value={f.texto} onChange={(e) => set('texto', e.target.value)} /></div>
      <div className="field"><label>Tipo</label><div className="chips">{TIPOS_RECADO.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={f.tipo === k} onClick={() => set('tipo', k)}>{l}</button>)}</div></div>
      {f.tipo === 'comprar' && <div className="field"><label htmlFor="er-o">Onde comprar?</label><input type="text" id="er-o" value={f.onde} onChange={(e) => set('onde', e.target.value)} /></div>}
      <div className="field"><label htmlFor="er-d">Dia</label>
        <div className="inline"><input type="date" id="er-d" value={f.data} onChange={(e) => set('data', e.target.value)} style={{ maxWidth: 200 }} />
          {f.data && <button type="button" className="btn sm" onClick={() => set('data', '')}>Sem dia</button>}
          {f.data !== hoje() && <button type="button" className="btn sm" onClick={() => set('data', hoje())}>Hoje</button>}</div></div>
      <div className="field"><label>Fotos</label><Fotos lista={f.fotos} onChange={(v) => set('fotos', v)} /></div>
      <div className="field"><label htmlFor="er-n">Notas <span className="small muted" style={{ fontWeight: 400 }}>(telefone, endereço, valor…)</span></label><textarea id="er-n" value={f.notas} onChange={(e) => set('notas', e.target.value)} /></div>
      <div className="navrow">
        <button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir</button>
        <button className="btn" onClick={() => setVirar(true)}>Virar tarefa</button>
        <button className="btn pri" onClick={() => { mudar('recado', r.id, { ...f, texto: f.texto.trim() || r.texto, onde: f.tipo === 'comprar' ? f.onde.trim() : '' }); onFechar() }}>Salvar</button>
      </div>
    </Sheet>
  )
}

/** Cartão de Hoje: recados do dia (e atrasados), com anotação rápida. */
export function CartaoRecados({ data }) {
  const { lista, criar, toast } = useStore()
  const [abrir, setAbrir] = useState(null)
  const [novo, setNovo] = useState('')
  const todos = lista('recado')
  const doDia = recadosDoDia(todos, data)
  const semDia = todos.filter((r) => !r.feito && !r.data).length
  function anotar(e) {
    e.preventDefault()
    const t = novo.trim()
    if (!t) return
    criar('recado', { texto: t, tipo: 'resolver', data, onde: '', notas: '', feito: false, criadoEm: new Date().toISOString() })
    setNovo('')
    toast('Recado anotado')
  }
  return (
    <>
      <SecFoto chave="sec-recados"><h2>Recados <span className="aux"><a href="#entrada">{doDia.length ? `${doDia.length} para ${data === hoje() ? 'hoje' : 'o dia'}` : 'ver todos'} ›</a></span></h2></SecFoto>
      <div className="listcard">
        <ul className="recados">
          {doDia.map((r) => <LinhaRecado key={r.id} r={r} onAbrir={setAbrir} semData={r.data === data} />)}
          {!doDia.length && <li className="small muted" style={{ padding: '10px 0' }}>Nenhum recado para {data === hoje() ? 'hoje' : 'este dia'}.{semDia ? <> Há <a href="#entrada">{semDia} sem dia</a>.</> : ''}</li>}
        </ul>
        <form className="rc-rapido" onSubmit={anotar}>
          <input type="text" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder={'Novo recado para ' + (data === hoje() ? 'hoje' : curto(data))} aria-label="Novo recado" />
          <button className="iconbtn" type="submit" aria-label="Anotar recado"><Ico n="plus" s={16} /></button>
        </form>
      </div>
      {abrir && <EditarRecado r={abrir} onFechar={() => setAbrir(null)} />}
    </>
  )
}
