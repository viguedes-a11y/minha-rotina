export const AREAS = {
  vida: 'Vida e moradia',
  trab: 'Trabalho e negócios',
  fin: 'Finanças',
  cresc: 'Crescimento pessoal',
  saude: 'Saúde',
}
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const DSEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const DSEM3 = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export const dt = (s) => new Date(s + 'T12:00:00')
export const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
export const hoje = () => iso(new Date())
export const addD = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d) }
export const segunda = (s) => { const d = dt(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d) }
export const diffD = (a, b) => Math.round((dt(b) - dt(a)) / 86400000)
export const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
export const dur = (m) => (m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : m + ' min')
export const curto = (s) => { if (!s) return ''; const d = dt(s); return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3) }
export const longo = (s) => { const d = dt(s); return DSEM[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] }
export const minutosAgora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
export const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2))
export const porOrdem = (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)

export function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

/* ---------- tarefas ---------- */
export function recorreEm(t, data) {
  const r = t.recorrencia
  if (!r) return false
  if (t.inicio && data < t.inicio) return false
  if (t.fim && data > t.fim) return false
  const dia = dt(data).getDay()
  if (r.tipo === 'diaria') return true
  if (r.tipo === 'semanal') return (r.dias || []).includes(dia)
  if (r.tipo === 'mensal') return dt(data).getDate() === dt(t.inicio || data).getDate()
  if (r.tipo === 'uteis') return dia >= 1 && dia <= 5
  const base = t.inicio || data
  if (r.tipo === 'anual') return data.slice(5) === base.slice(5)
  if (r.tipo === 'personalizado') {
    const n = Math.max(1, +r.intervalo || 1)
    if (r.unidade === 'dia') return diffD(base, data) % n === 0
    if (r.unidade === 'semana') { const sem = Math.round(diffD(segunda(base), segunda(data)) / 7); return sem % n === 0 && ((r.dias || []).length ? r.dias.includes(dia) : dia === dt(base).getDay()) }
    const meses = (dt(data).getFullYear() - dt(base).getFullYear()) * 12 + dt(data).getMonth() - dt(base).getMonth()
    if (r.unidade === 'mes') return meses % n === 0 && dt(data).getDate() === dt(base).getDate()
    if (r.unidade === 'ano') return meses % (12 * n) === 0 && data.slice(5) === base.slice(5)
  }
  return false
}

const DSEM_L = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
/** Resumo da repetição: “Toda semana na ter.”, “A cada 2 meses no dia 24”… */
export function textoRepeticao(r, base) {
  if (!r) return 'Não repete'
  const b = base || hoje()
  const dd = (ds) => ds.map((d) => DSEM3[d].toLowerCase()).join(', ')
  if (r.tipo === 'diaria') return 'Todo dia'
  if (r.tipo === 'uteis') return 'Dias úteis (seg a sex)'
  if (r.tipo === 'semanal') return 'Toda semana ' + ((r.dias || []).length ? 'na ' + dd(r.dias) : '')
  if (r.tipo === 'mensal') return 'Todo mês no dia ' + dt(b).getDate()
  if (r.tipo === 'anual') return 'Todo ano em ' + curto(b)
  if (r.tipo === 'personalizado') {
    const n = Math.max(1, +r.intervalo || 1)
    const u = { dia: ['dia', 'dias'], semana: ['semana', 'semanas'], mes: ['mês', 'meses'], ano: ['ano', 'anos'] }[r.unidade || 'semana']
    const cada = n === 1 ? (r.unidade === 'semana' || r.unidade === 'dia' ? 'Toda ' : 'Todo ') + u[0] : `A cada ${n} ${u[1]}`
    if (r.unidade === 'semana') return cada + ' na ' + dd((r.dias || []).length ? r.dias : [dt(b).getDay()])
    if (r.unidade === 'mes') return cada + ' no dia ' + dt(b).getDate()
    if (r.unidade === 'ano') return cada + ' em ' + curto(b)
    return cada
  }
  return 'Repete'
}
export const nomeDiaSemana = (d) => DSEM_L[dt(d).getDay()]
export const feitaEm = (t, data) => (t.recorrencia ? (t.concluidas || []).includes(data) : !!t.feita)

export function tarefasDoDia(tarefas, data) {
  return tarefas.filter((t) => !t.entrada && (t.recorrencia ? recorreEm(t, data) : t.data === data))
}
export function tarefasDaSemana(tarefas, seg) {
  const fim = addD(seg, 6)
  return tarefas.filter((t) => !t.entrada && !t.recorrencia && ((t.data && t.data >= seg && t.data <= fim) || (!t.data && t.semana === seg)))
}
export function execucao(tarefas, seg) {
  const w = tarefasDaSemana(tarefas, seg)
  const f = w.filter((t) => t.feita).length
  return { f, n: w.length, pct: w.length ? Math.round((f / w.length) * 100) : 0 }
}
/** A tarefa pertence ao projeto (principal ou um dos outros projetos ligados)? `ids`: id ou Set de ids. */
export const tarefaNoProjeto = (t, ids) => { const tem = typeof ids === 'string' ? (x) => x === ids : (x) => ids.has(x); return tem(t.projetoId) || (t.outrosProjetos || []).some(tem) }
/** Ordem por prioridade 1–5 (1 primeiro; sem prioridade por último) e depois pela data limite. */
export const porPrio = (a, b) => (a.prio || 9) - (b.prio || 9) || (a.prazo || '9999').localeCompare(b.prazo || '9999')
export function progressoProjeto(tarefas, pid) {
  const ts = tarefas.filter((t) => tarefaNoProjeto(t, pid) && !t.recorrencia)
  if (!ts.length) return null
  return Math.round((ts.filter((t) => t.feita).length / ts.length) * 100)
}

/* ---------- ciclos ---------- */
// Um ciclo padrão tem 12 semanas de execução + 1 de revisão. Ciclos com data de fim própria
// (ex.: “de hoje até 3 de janeiro”) contam as semanas de segunda a domingo dentro do período.
export const fimCiclo = (c) => c.fim || addD(c.inicio, 90)
export const semanasCiclo = (c) => diffD(segunda(c.inicio), segunda(fimCiclo(c))) / 7 + 1
export const semanasExecucao = (c) => (c.fim ? semanasCiclo(c) : 12)
export function cicloAtual(ciclos, data) {
  const ord = [...ciclos].sort((a, b) => (a.inicio < b.inicio ? -1 : 1))
  const atual = ord.find((c) => data >= c.inicio && data <= fimCiclo(c))
  if (atual) return { ciclo: atual, semana: diffD(segunda(atual.inicio), segunda(data)) / 7 + 1, total: semanasExecucao(atual) }
  const prox = ord.find((c) => c.inicio > data)
  return { ciclo: null, proximo: prox || null }
}
export const rotuloSemana = (c) => (c.ciclo ? (c.semana > c.total ? 'semana de revisão' : `semana ${c.semana} de ${c.total}`) : '')

/* ---------- tempo ---------- */
export const fmtMin = (m) => { m = +m || 0; if (!m) return ''; const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${r ? String(r).padStart(2, '0') : ''}` : `${r} min` }
export const somaEstimativa = (ts) => ts.reduce((n, t) => n + (+t.estimativa || 0), 0)
export const aPlanejar = (tarefas) => tarefas.filter((t) => !t.recorrencia && !t.entrada && !t.feita && !t.data)

/* ---------- fotos ---------- */
export async function reduzirImagem(file, max = 1400) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return await new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.82))
  } catch {
    return file
  } finally {
    URL.revokeObjectURL(url)
  }
}

/* ---------- horas trabalhadas ---------- */
export function idsDoProjeto(projetos, pid) {
  const ids = new Set([pid])
  let mudou = true
  while (mudou) { mudou = false; for (const p of projetos) if (p.paiId && ids.has(p.paiId) && !ids.has(p.id)) { ids.add(p.id); mudou = true } }
  return ids
}
/** Projetos em árvore (principal, depois os subprojetos de cada um, em qualquer nível), com a profundidade. */
export function arvoreProjetos(projetos, filtro = () => true) {
  const out = []
  const vistos = new Set()
  const filhos = (pid) => projetos.filter((p) => (p.paiId || '') === pid && filtro(p)).sort(porOrdem)
  const desce = (p, nivel) => { if (vistos.has(p.id) || nivel > 8) return; vistos.add(p.id); out.push({ p, nivel }); for (const f of filhos(p.id)) desce(f, nivel + 1) }
  for (const r of filhos('')) desce(r, 0)
  for (const p of projetos) if (!vistos.has(p.id) && filtro(p)) out.push({ p, nivel: 0 }) // pai arquivado ou ausente
  return out
}
/** Caminho do projeto até o principal (do principal para ele). */
export function caminhoProjeto(projetos, id) {
  const c = []
  let p = projetos.find((x) => x.id === id)
  while (p && c.length < 10) { c.unshift(p); p = p.paiId ? projetos.find((x) => x.id === p.paiId) : null }
  return c
}
export function horasProjeto(sessoes, projetos, pid, desde = '') {
  const ids = idsDoProjeto(projetos, pid)
  return sessoes.filter((s) => ids.has(s.projetoId) && (!desde || (s.data || '') >= desde)).reduce((n, s) => n + (+s.min || 0), 0)
}

/* Pomodoros 30/10 dentro dos blocos do DRD. Um bloco ligado a projeto divide-se em pomodoros
   (pode ser ligado/desligado em cada bloco com `pomodoro`). */
export const RITMO = { trab: 30, pausa: 10 }
// Pomodoros só quando ligados no bloco (lápis do bloco ou DRD).
export const usaPomodoro = (b) => b.pomodoro === true
export function pomodorosDoBloco(b) {
  if (!b || !usaPomodoro(b)) return []
  const out = []
  for (let s = b.inicio; s + RITMO.trab <= b.fim; s += RITMO.trab + RITMO.pausa) out.push({ i: out.length, inicio: s, fim: s + RITMO.trab, pausaFim: Math.min(s + RITMO.trab + RITMO.pausa, b.fim) })
  return out
}
/** Minutos do bloco que sobram depois dos pomodoros (para ajustar o DRD). */
export const sobraPomodoros = (b) => { const ps = pomodorosDoBloco(b); return ps.length ? b.fim - ps[ps.length - 1].pausaFim : b.fim - b.inicio }
/** Novo fim para o bloco caber um número inteiro de ciclos 30/10. */
export const fimAjustado = (b) => b.inicio + Math.max(1, Math.round((b.fim - b.inicio) / (RITMO.trab + RITMO.pausa))) * (RITMO.trab + RITMO.pausa)
