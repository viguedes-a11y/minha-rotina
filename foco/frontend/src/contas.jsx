// Contas a pagar (projeto Financeiro): cada conta é uma tarefa com vencimento e repetição
// (conta: true, valor, inicio = 1º vencimento, recorrencia). Aparece sozinha nas tarefas do dia do
// vencimento; marcar como paga marca aquela ocorrência.
import { useState } from 'react'
import { useStore } from './store'
import { Confirmar, EscolherRepeticao, Ico, Sheet, useTarefa } from './ui'
import { DSEM3, addD, curto, feitaEm, hoje, recorreEm, textoRepeticao } from './util'

export const reais = (v) => (v ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '')
const lerValor = (s) => { const v = parseFloat(String(s || '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(v) ? Math.round(v * 100) / 100 : 0 }

/** Próximo vencimento ainda não pago (olha até 40 dias para trás, para mostrar as atrasadas). */
export function proximoVencimento(t) {
  const h = hoje()
  if (!t.recorrencia) return t.feita ? null : t.inicio || t.data || null
  for (let i = -40; i <= 400; i++) {
    const d = addD(h, i)
    if (recorreEm(t, d) && !feitaEm(t, d)) return d
  }
  return null
}

const quando = (d, receber) => {
  const h = hoje()
  const v = receber ? 'receber' : 'vence'
  if (!d) return ''
  if (d < h) return (receber ? 'não recebida · ' : 'atrasada · ') + curto(d)
  if (d === h) return v + ' hoje'
  if (d === addD(h, 1)) return v + ' amanhã'
  return v + ' ' + DSEM3[new Date(d + 'T12:00').getDay()].toLowerCase() + ' ' + curto(d)
}

/** Soma de todas as ocorrências de cada conta dentro do mês (semanal conta 4 ou 5 vezes; única, só se cair no mês). */
export function totalDoMes(contas, ano, mes) {
  const ini = new Date(ano, mes, 1, 12), n = new Date(ano, mes + 1, 0).getDate()
  const dias = Array.from({ length: n }, (_, i) => { const d = new Date(ini); d.setDate(i + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })
  let pagar = 0, receber = 0, falta = 0
  for (const t of contas) {
    const v = +t.valor || 0
    if (!v) continue
    const oc = t.recorrencia ? dias.filter((d) => recorreEm(t, d)) : dias.filter((d) => d === (t.inicio || t.data))
    for (const d of oc) {
      if (t.receber) receber += v; else pagar += v
      if (!t.receber && !feitaEm(t, d)) falta += v
    }
  }
  return { pagar, receber, falta }
}

export function ContasDoProjeto({ p }) {
  const { lista } = useStore()
  const { alternar } = useTarefa()
  const [abrir, setAbrir] = useState(null)
  const contas = lista('tarefa').filter((t) => t.conta && t.projetoId === p.id)
    .map((t) => ({ t, prox: proximoVencimento(t) }))
    .sort((a, b) => (a.prox || '9999').localeCompare(b.prox || '9999'))
  const agora = new Date()
  const tot = totalDoMes(contas.map((c) => c.t), agora.getFullYear(), agora.getMonth())
  const MESES_N = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
  return (
    <>
      <h2>Contas <span className="aux"><button className="tlink" style={{ textDecoration: 'underline' }} onClick={() => setAbrir('nova')}>+ conta</button></span></h2>
      {(tot.pagar > 0 || tot.receber > 0) && (
        <div className="contas-tot">
          <span className="eyebrow">Em {MESES_N[agora.getMonth()]}</span>
          <div><span className="small muted">a pagar</span><b className="num">{reais(tot.pagar) || 'R$ 0,00'}</b>{tot.falta > 0 && tot.falta < tot.pagar && <span className="small muted">falta {reais(tot.falta)}</span>}</div>
          <div><span className="small muted">a receber</span><b className="num rec">{reais(tot.receber) || 'R$ 0,00'}</b></div>
        </div>
      )}
      {contas.length ? (
        <div className="listcard"><ul className="contas">{contas.map(({ t, prox }) => (
          <li key={t.id} className={(prox && prox < hoje() ? 'atrasada' : '') + (t.receber ? ' receber' : '')}>
            {prox
              ? <button className="pm-chk" onClick={() => alternar(t, prox)} aria-label={`${t.receber ? 'Recebi' : 'Paguei'} ${t.titulo} (${curto(prox)})`} title={t.receber ? 'Marcar como recebida' : 'Marcar como paga'} />
              : <span className="pm-chk on" aria-hidden="true"><Ico n="check" s={11} /></span>}
            <button className="conta-c" onClick={() => setAbrir(t)}>
              <span className="conta-n">{t.receber && <span className="tag-rec">receber</span>}{t.titulo}{t.valor ? <b className="num"> · {reais(t.valor)}</b> : null}</span>
              <span className="small muted">{prox ? quando(prox, t.receber) : t.receber ? 'recebida' : 'paga'}{t.recorrencia ? ' · ' + textoRepeticao(t.recorrencia, t.inicio || hoje()).toLowerCase() : ''}</span>
            </button>
          </li>))}</ul></div>
      ) : <p className="small muted">Cadastre as contas com vencimento e repetição: no dia do vencimento elas aparecem nas tarefas, e você marca quando pagar.</p>}
      {abrir && <EditarConta conta={abrir === 'nova' ? null : abrir} p={p} onFechar={() => setAbrir(null)} />}
    </>
  )
}

function EditarConta({ conta, p, onFechar }) {
  const { criar, mudar, remover, toast } = useStore()
  const [f, setF] = useState({ receber: !!conta?.receber, titulo: conta?.titulo || '', valor: conta?.valor ? String(conta.valor).replace('.', ',') : '', venc: conta?.inicio || conta?.data || hoje(), rec: conta ? conta.recorrencia || null : { tipo: 'mensal' }, notas: conta?.descricao || '' })
  const [rep, setRep] = useState(false)
  const [conf, setConf] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  // Trocar a data acompanha a repetição semanal de um dia só (ex.: escolheu “semanal” antes de mudar a data).
  const mudarVenc = (d) => setF((x) => {
    const r = x.rec
    const umDia = r && (r.tipo === 'semanal' || (r.tipo === 'personalizado' && r.unidade === 'semana')) && (r.dias || []).length <= 1
    return { ...x, venc: d, rec: umDia && d ? { ...r, dias: [new Date(d + 'T12:00').getDay()] } : r }
  })
  if (rep) return <EscolherRepeticao valor={f.rec} base={f.venc} onChange={(r) => set('rec', r)} onFechar={() => setRep(false)} />
  if (conf) return <Confirmar texto={`Excluir a conta “${conta.titulo}”?`} onSim={() => { remover('tarefa', conta.id); onFechar() }} onNao={() => setConf(false)} />
  function salvar(e) {
    e.preventDefault()
    const titulo = f.titulo.trim()
    if (!titulo) { toast('Escreva o nome da conta.'); return }
    const dados = { titulo, receber: f.receber, valor: lerValor(f.valor), descricao: f.notas.trim(), conta: true, projetoId: p.id, area: p.area || 'fin',
      ...(f.rec ? { recorrencia: f.rec, inicio: f.venc, data: null } : { recorrencia: null, data: f.venc, inicio: f.venc }) }
    if (conta) mudar('tarefa', conta.id, dados)
    else { criar('tarefa', { ...dados, semana: null, feita: false, prioridade: false, estimativa: 0, concluidas: [], criadoEm: new Date().toISOString() }); toast((f.receber ? 'A receber cadastrado · ' : 'Conta cadastrada · ') + quando(f.venc, f.receber)) }
    onFechar()
  }
  return (
    <Sheet titulo={conta ? (conta.receber ? 'A receber' : 'Conta') : 'Nova conta'} onFechar={onFechar}>
      <form onSubmit={salvar}>
        <div className="field"><div className="chips">{[[false, 'A pagar'], [true, 'A receber']].map(([v, l]) => <button key={l} type="button" className="chip" aria-pressed={f.receber === v} onClick={() => set('receber', v)}>{l}</button>)}</div></div>
        <div className="field"><label htmlFor="ct-n">{f.receber ? 'O que vou receber' : 'Conta'}</label><input type="text" id="ct-n" autoFocus={!conta} value={f.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ex.: luz, internet, escola" /></div>
        <div className="datas2">
          <div className="field"><label htmlFor="ct-v">Valor (R$)</label><input type="text" id="ct-v" inputMode="decimal" value={f.valor} onChange={(e) => set('valor', e.target.value)} placeholder="0,00" /></div>
          <div className="field"><label htmlFor="ct-d">{f.receber ? (f.rec ? '1º dia de receber' : 'Dia de receber') : f.rec ? '1º vencimento' : 'Vencimento'}</label><input type="date" id="ct-d" value={f.venc} onChange={(e) => mudarVenc(e.target.value)} /></div>
        </div>
        <div className="field"><label>Repetir</label><button type="button" className="quando-btn" onClick={() => setRep(true)}><Ico n="repeat" s={15} /><span>{f.rec ? textoRepeticao(f.rec, f.venc) : 'Não repete (só uma vez)'}</span><Ico n="down" s={13} /></button></div>
        <div className="field"><label htmlFor="ct-o">Notas <span className="small muted" style={{ fontWeight: 400 }}>(código de barras, como pagar…)</span></label><textarea id="ct-o" value={f.notas} onChange={(e) => set('notas', e.target.value)} /></div>
        <div className="navrow">
          {conta ? <button type="button" className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir</button> : <span />}
          <button type="submit" className="btn pri">Salvar</button>
        </div>
      </form>
    </Sheet>
  )
}

/** Contas do dia (e, em hoje, as atrasadas ainda não pagas), no alto da Agenda e das Tarefas. */
export function ContasDoDia({ data }) {
  const { lista, um } = useStore()
  const { alternar } = useTarefa()
  const ehHoje = data === hoje()
  const contas = lista('tarefa').filter((t) => t.conta)
  const linhas = []
  for (const t of contas) {
    if (t.recorrencia) {
      if (recorreEm(t, data) && !feitaEm(t, data)) linhas.push({ t, d: data })
      else if (ehHoje) { const p = proximoVencimento(t); if (p && p < data) linhas.push({ t, d: p }) }
    } else if (!t.feita && ((t.inicio || t.data) === data || (ehHoje && (t.inicio || t.data) < data))) linhas.push({ t, d: t.inicio || t.data })
  }
  if (!linhas.length) return null
  linhas.sort((a, b) => a.d.localeCompare(b.d))
  return (
    <div className="contas-dia">
      {linhas.map(({ t, d }) => {
        const pj = t.projetoId ? um('projeto', t.projetoId) : null
        return (
          <div key={t.id + d} className={'conta-dia' + (d < hoje() ? ' atrasada' : '')}>
            <button className="pm-chk" onClick={() => alternar(t, d)} aria-label={`${t.receber ? 'Recebi' : 'Paguei'} ${t.titulo} (${curto(d)})`} title={t.receber ? 'Marcar como recebida' : 'Marcar como paga'} />
            <a className="conta-c" href={pj ? '#p-' + pj.id : '#projetos'}>
              <span className="conta-n">{t.receber ? '📥 ' : '💳 '}{t.titulo}{t.valor ? <b className="num"> · {reais(t.valor)}</b> : null}</span>
              <span className="small muted">{quando(d, t.receber)}</span>
            </a>
          </div>
        )
      })}
    </div>
  )
}
