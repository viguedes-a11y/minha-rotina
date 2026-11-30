// Cronômetro de foco (ritmo 30 + 10) atrelado a uma tarefa.
// O estado fica no aparelho (localStorage) com horários absolutos: continua certo se a tela
// bloquear ou se você trocar de página. O tempo trabalhado é somado na tarefa.
import { useEffect, useState } from 'react'

const CHAVE = 'foco.timer'
const PADRAO = { rodando: false, fase: 'trabalho', inicio: 0, pausadoEm: 0, contaDesde: 0, ciclo: 1, trab: 30, casa: 10, tarefaId: '', tarefaTitulo: '', pomo: null, proxPomo: null, modo: 'pomodoro' }
let audio = null
let aoContar = null
let aoPomodoro = null

/** O app registra aqui como somar minutos numa tarefa. */
export function registrarTempo(fn) { aoContar = fn }
/** O app registra aqui o que fazer quando um pomodoro do DRD termina: marca como feito e
 *  devolve o próximo pomodoro do bloco ({ pomo, tarefa }) ou null. */
export function registrarPomodoro(fn) { aoPomodoro = fn }
/** Pomodoro do DRD terminado: devolve o que vem depois. */
function fecharPomodoro(s) {
  if (!s.pomo || !aoPomodoro) return null
  try { return aoPomodoro(s.pomo) || null } catch { return null }
}

function ler() {
  try { return { ...PADRAO, ...(JSON.parse(localStorage.getItem(CHAVE)) || {}) } } catch { return { ...PADRAO } }
}
function gravar(s) {
  try { localStorage.setItem(CHAVE, JSON.stringify(s)) } catch { /* sem armazenamento */ }
  window.dispatchEvent(new Event('foco-timer'))
}
export const duracao = (s) => (s.fase === 'trabalho' ? s.trab : s.casa) * 60000
export function restante(s, agora = Date.now()) {
  if (!s.inicio) return duracao(s)
  const corrido = (s.pausadoEm || agora) - s.inicio
  return Math.max(0, duracao(s) - corrido)
}
/** Cronômetro: tempo corrido desde o início (sem contar pausas). */
export function decorrido(s, agora = Date.now()) { return s.inicio ? Math.max(0, (s.pausadoEm || agora) - s.inicio) : 0 }
export const hms = (ms) => { const t = Math.floor(ms / 1000); const h = Math.floor(t / 3600); return (h ? h + ':' : '') + String(Math.floor((t % 3600) / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') }
/** Modo preferido no aparelho: 'pomodoro' (30/10) ou 'cronometro' (sem pausas). */
export const modoPreferido = () => { try { return localStorage.getItem('foco.modoTimer') || 'pomodoro' } catch { return 'pomodoro' } }
export const pausaPreferida = () => { try { return +localStorage.getItem('foco.pausa') || 10 } catch { return 10 } }
export const guardarPausa = (m) => { try { localStorage.setItem('foco.pausa', String(m)) } catch { /* sem armazenamento */ } }
export const guardarModo = (m) => { try { localStorage.setItem('foco.modoTimer', m) } catch { /* sem armazenamento */ } }
export const mmss = (ms) => { const t = Math.ceil(ms / 1000); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') }

/** Soma na tarefa o tempo de trabalho ainda não contado. */
function contabilizar(s, fim) {
  if (!s.rodando || s.fase !== 'trabalho' || !s.tarefaId || !aoContar) return
  const de = Math.max(s.inicio, s.contaDesde || 0)
  const ate = s.modo === 'cronometro' ? (s.pausadoEm || fim || Date.now()) : Math.min(s.pausadoEm || fim || Date.now(), s.inicio + duracao(s))
  const min = Math.round((ate - de) / 60000)
  if (min > 0) aoContar(s.tarefaId, min)
}

function som() {
  try {
    if (!audio) return
    ;[660, 880, 660].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = 'sine'; o.frequency.value = f
      const t = audio.currentTime + i * 0.28
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.26)
    })
  } catch { /* sem som */ }
}
function avisar(titulo, texto) {
  som()
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]) } catch { /* sem vibração */ }
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification(titulo, { body: texto, icon: '/icone-192.png' }) } catch { /* sem notificação */ }
}
function prepararAviso() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume() } catch { /* sem som */ }
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission() } catch { /* sem notificação */ }
}

export const acoes = {
  /** Começa (ou recomeça) um bloco de trabalho focado numa tarefa. */
  focar(tarefa, trab, casa, pomo) {
    prepararAviso()
    const s = ler()
    contabilizar(s)
    const agora = Date.now()
    gravar({ ...s, rodando: true, fase: 'trabalho', inicio: agora, contaDesde: agora, pausadoEm: 0, ciclo: s.rodando ? s.ciclo : 1,
      trab: trab || s.trab, casa: casa || s.casa, tarefaId: tarefa ? tarefa.id : '', tarefaTitulo: tarefa ? tarefa.titulo : '', pomo: pomo || null, proxPomo: null, modo: 'pomodoro' })
  },
  /** Cronômetro: conta o tempo direto, sem pausas de 10 min (ex.: produção, trabalho braçal). */
  cronometro(tarefa) {
    prepararAviso()
    const s = ler()
    contabilizar(s)
    const agora = Date.now()
    gravar({ ...s, rodando: true, modo: 'cronometro', fase: 'trabalho', inicio: agora, contaDesde: agora, pausadoEm: 0, ciclo: 1,
      tarefaId: tarefa ? tarefa.id : '', tarefaTitulo: tarefa ? tarefa.titulo : '', pomo: null, proxPomo: null })
  },
  /** Começa no modo preferido do aparelho. */
  comecar(tarefa) { if (modoPreferido() === 'cronometro') acoes.cronometro(tarefa); else acoes.focar(tarefa, 30, pausaPreferida()) },
  /** Troca a tarefa sem reiniciar o relógio (o tempo até aqui fica na tarefa anterior). */
  trocarTarefa(tarefa) {
    const s = ler()
    contabilizar(s)
    gravar({ ...s, contaDesde: Date.now(), tarefaId: tarefa ? tarefa.id : '', tarefaTitulo: tarefa ? tarefa.titulo : '' })
  },
  /** Muda a duração da pausa (10 ou 15 min) sem parar o timer. */
  mudarPausa(min) { const s = ler(); gravar({ ...s, casa: min }) },
  pausar() { const s = ler(); if (s.rodando && !s.pausadoEm) gravar({ ...s, pausadoEm: Date.now() }) },
  continuar() {
    const s = ler()
    try { audio && audio.resume() } catch { /* sem som */ }
    if (s.pausadoEm) { const d = Date.now() - s.pausadoEm; gravar({ ...s, inicio: s.inicio + d, contaDesde: (s.contaDesde || s.inicio) + d, pausadoEm: 0 }) }
  },
  pular() {
    const s = ler()
    if (s.modo === 'cronometro') return
    contabilizar(s)
    // Pular depois de 20 min de foco conta o pomodoro como feito.
    const fez = s.fase === 'trabalho' && s.inicio && (s.pausadoEm || Date.now()) - s.inicio >= 20 * 60000
    gravar(proxima({ ...s, proxPomo: fez ? fecharPomodoro(s) : s.proxPomo }, Date.now()))
  },
  parar() { const s = ler(); contabilizar(s); gravar({ ...s, rodando: false, inicio: 0, pausadoEm: 0, contaDesde: 0 }) },
}
function proxima(s, agora) {
  if (s.fase === 'trabalho') return { ...s, fase: 'casa', inicio: agora, pausadoEm: 0 }
  const px = s.proxPomo
  const seguinte = px ? { pomo: px.pomo, proxPomo: null, ...(px.tarefa ? { tarefaId: px.tarefa.id, tarefaTitulo: px.tarefa.titulo } : {}) } : { pomo: null, proxPomo: null }
  return { ...s, ...seguinte, fase: 'trabalho', inicio: agora, contaDesde: agora, pausadoEm: 0, ciclo: s.ciclo + 1 }
}

/** Estado vivo do cronômetro. Só a instância “principal” (uma por app) troca de fase e avisa. */
export function useTimer(proximaTarefa, principal = false) {
  const [s, setS] = useState(ler)
  const [, tick] = useState(0)
  useEffect(() => {
    const at = () => setS(ler())
    window.addEventListener('foco-timer', at)
    window.addEventListener('storage', at)
    const id = setInterval(() => {
      if (principal) {
        const cur = ler()
        if (cur.rodando && cur.modo !== 'cronometro' && !cur.pausadoEm && restante(cur) <= 0) {
          const fim = cur.inicio + duracao(cur)
          let prox = cur.proxPomo
          if (cur.fase === 'trabalho') { contabilizar(cur, fim); prox = fecharPomodoro(cur) }
          gravar(proxima({ ...cur, proxPomo: prox }, Math.max(fim, Date.now() - 1000)))
          if (cur.fase === 'trabalho') avisar('Hora da pausa de ' + cur.casa + ' min', proximaTarefa ? 'Próxima: ' + proximaTarefa : 'Levante, respire e cuide da casa.')
          else avisar('De volta ao trabalho', cur.tarefaTitulo ? 'Foco em: ' + cur.tarefaTitulo : cur.trab + ' minutos de foco.')
        }
      }
      tick((n) => n + 1)
    }, 1000)
    return () => { window.removeEventListener('foco-timer', at); window.removeEventListener('storage', at); clearInterval(id) }
  }, [proximaTarefa, principal])
  return { ...s, resta: restante(s), corrido: decorrido(s) }
}
