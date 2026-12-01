// Timer de foco atrelado a uma tarefa.
// Fases: “trabalho” (foco de 30 min), “casa” (tarefa de 10 ou 15 min) e “descanso” (pausa, tempo à escolha).
// Ao fim de cada período o timer PARA, toca um alarme e espera a escolha do próximo (não começa sozinho).
// O estado fica no aparelho (localStorage) com horários absolutos: continua certo se a tela bloquear
// ou se você trocar de página. Com os avisos ligados, o servidor manda uma notificação na hora do fim.
import { useEffect, useState } from 'react'
import { agendarAviso, cancelarAviso } from './avisos'

const CHAVE = 'foco.timer'
const PADRAO = { rodando: false, fase: 'trabalho', inicio: 0, pausadoEm: 0, contaDesde: 0, ciclo: 1, trab: 30, casa: 10, descanso: 10, tarefaId: '', tarefaTitulo: '', pomo: null, proxPomo: null, modo: 'pomodoro', terminou: null, terminouEm: 0 }
let audio = null
let aoContar = null
let aoPomodoro = null
let alarmeId = null

/** O app registra aqui como somar minutos numa tarefa. */
export function registrarTempo(fn) { aoContar = fn }
/** O app registra aqui o que fazer quando um pomodoro do DRD termina: marca como feito e
 *  devolve o próximo pomodoro do bloco ({ pomo, tarefa }) ou null. */
export function registrarPomodoro(fn) { aoPomodoro = fn }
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
export const duracao = (s) => (s.fase === 'trabalho' ? s.trab : s.fase === 'casa' ? s.casa : s.descanso) * 60000
export function restante(s, agora = Date.now()) {
  if (!s.inicio) return duracao(s)
  const corrido = (s.pausadoEm || agora) - s.inicio
  return Math.max(0, duracao(s) - corrido)
}
/** Cronômetro: tempo corrido desde o início (sem contar pausas). */
export function decorrido(s, agora = Date.now()) { return s.inicio ? Math.max(0, (s.pausadoEm || agora) - s.inicio) : 0 }
export const hms = (ms) => { const t = Math.floor(ms / 1000); const h = Math.floor(t / 3600); return (h ? h + ':' : '') + String(Math.floor((t % 3600) / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') }
/** Modo preferido no aparelho: 'pomodoro' (30 min + escolha) ou 'cronometro' (sem pausas). */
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
  if (min > 0) aoContar(s.tarefaId, min, s.pomo ? s.pomo.blocoId + ':' + s.pomo.i : '')
}

/* ---------- alarme ---------- */
function tocar() {
  try {
    if (!audio) return
    audio.resume()
    const notas = [784, 988, 1175, 988, 784]
    notas.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = 'triangle'; o.frequency.value = f
      const t = audio.currentTime + i * 0.22
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.52)
    })
  } catch { /* sem som */ }
}
/** Toca o alarme algumas vezes (para quando você escolhe o próximo passo ou toca em “ok”). */
function avisar(titulo, texto) {
  pararAlarme()
  let n = 0
  const um = () => { tocar(); try { if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 300]) } catch { /* sem vibração */ } if (++n >= 4) pararAlarme() }
  um(); alarmeId = setInterval(um, 2500)
  try {
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden && navigator.serviceWorker) {
      navigator.serviceWorker.ready.then((r) => r.showNotification(titulo, { body: texto, icon: '/icone-192.png', tag: 'foco-timer', renotify: true }))
    }
  } catch { /* sem notificação */ }
}
export function pararAlarme() { if (alarmeId) { clearInterval(alarmeId); alarmeId = null } }
function prepararAviso() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume() } catch { /* sem som */ }
  // iPhone: toca mesmo com o botão de silencioso (iOS 17+).
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch { /* sem suporte */ }
}

/** Texto do aviso de fim de cada fase. */
function textoFim(s) {
  if (s.fase === 'trabalho') return ['Foco concluído ✓', `${s.trab} min${s.tarefaTitulo ? ' em ' + s.tarefaTitulo : ''}. Escolha: tarefa de 10 min, pausa ou mais um foco.`]
  if (s.fase === 'casa') return ['Tarefa de casa concluída ✓', 'Hora de voltar ao foco ou fazer uma pausa.']
  return ['Pausa terminou', 'Quando quiser, comece o próximo foco.']
}
/** Agenda no servidor o aviso do fim desta fase (para o celular avisar mesmo bloqueado). */
function agendarFim(s) {
  if (!s.rodando || s.modo === 'cronometro' || s.pausadoEm) { cancelarAviso(); return }
  const [titulo, texto] = textoFim(s)
  agendarAviso(s.inicio + duracao(s) + 2000, titulo, texto)
}
/** Fim de uma fase: para, guarda o que terminou e avisa. */
function terminar(cur, fim, local = true) {
  let prox = cur.proxPomo
  if (cur.fase === 'trabalho') { contabilizar(cur, fim); prox = fecharPomodoro(cur) || prox }
  gravar({ ...cur, rodando: false, inicio: 0, pausadoEm: 0, contaDesde: 0, terminou: cur.fase, terminouEm: fim, proxPomo: prox })
  if (local) { cancelarAviso(); const [t, x] = textoFim(cur); avisar(t, x) }
}

export const acoes = {
  /** Começa um foco de 30 min numa tarefa. */
  focar(tarefa, trab, casa, pomo) {
    prepararAviso(); pararAlarme()
    const s = ler()
    contabilizar(s)
    const agora = Date.now()
    const novo = { ...s, rodando: true, fase: 'trabalho', inicio: agora, contaDesde: agora, pausadoEm: 0, ciclo: s.terminou ? s.ciclo + 1 : 1,
      trab: trab || s.trab, casa: casa || s.casa, tarefaId: tarefa ? tarefa.id : '', tarefaTitulo: tarefa ? tarefa.titulo : '', pomo: pomo || null, proxPomo: null, modo: 'pomodoro', terminou: null }
    gravar(novo); agendarFim(novo)
  },
  /** Cronômetro: conta o tempo direto, sem pausas (ex.: produção, trabalho braçal). */
  cronometro(tarefa) {
    prepararAviso(); pararAlarme(); cancelarAviso()
    const s = ler()
    contabilizar(s)
    const agora = Date.now()
    gravar({ ...s, rodando: true, modo: 'cronometro', fase: 'trabalho', inicio: agora, contaDesde: agora, pausadoEm: 0, ciclo: 1,
      tarefaId: tarefa ? tarefa.id : '', tarefaTitulo: tarefa ? tarefa.titulo : '', pomo: null, proxPomo: null, terminou: null })
  },
  /** Começa no modo preferido do aparelho. */
  comecar(tarefa) { if (modoPreferido() === 'cronometro') acoes.cronometro(tarefa); else acoes.focar(tarefa, 30) },
  /** Depois de um período: começa o próximo que você escolheu (“trabalho”, “casa” ou “descanso”). */
  seguir(fase, min) {
    prepararAviso(); pararAlarme()
    const s = ler()
    const agora = Date.now()
    let extra = {}
    if (fase === 'trabalho') {
      const px = s.proxPomo
      extra = { ciclo: (s.ciclo || 0) + 1, proxPomo: null, pomo: px ? px.pomo : null, ...(px && px.tarefa ? { tarefaId: px.tarefa.id, tarefaTitulo: px.tarefa.titulo } : {}) }
    }
    if (fase === 'casa') { extra.casa = min || s.casa; guardarPausa(extra.casa) }
    if (fase === 'descanso') extra.descanso = min || s.descanso
    const novo = { ...s, ...extra, rodando: true, modo: 'pomodoro', fase, inicio: agora, contaDesde: agora, pausadoEm: 0, terminou: null }
    gravar(novo); agendarFim(novo)
  },
  /** Troca a tarefa sem reiniciar o relógio (o tempo até aqui fica na tarefa anterior). */
  trocarTarefa(tarefa) {
    const s = ler()
    contabilizar(s)
    const novo = { ...s, contaDesde: Date.now(), tarefaId: tarefa ? tarefa.id : '', tarefaTitulo: tarefa ? tarefa.titulo : '' }
    gravar(novo); if (novo.rodando) agendarFim(novo)
  },
  pausar() { const s = ler(); if (s.rodando && !s.pausadoEm) { gravar({ ...s, pausadoEm: Date.now() }); cancelarAviso() } },
  continuar() {
    const s = ler()
    prepararAviso()
    if (s.pausadoEm) { const d = Date.now() - s.pausadoEm; const novo = { ...s, inicio: s.inicio + d, contaDesde: (s.contaDesde || s.inicio) + d, pausadoEm: 0 }; gravar(novo); agendarFim(novo) }
  },
  /** Encerra o período agora (sem esperar o tempo acabar) e mostra as opções do próximo. */
  pular() {
    const s = ler()
    if (s.modo === 'cronometro' || !s.rodando) return
    pararAlarme(); cancelarAviso()
    let prox = s.proxPomo
    if (s.fase === 'trabalho') {
      contabilizar(s)
      // Encerrar depois de 20 min de foco conta o pomodoro como feito.
      if (s.inicio && (s.pausadoEm || Date.now()) - s.inicio >= 20 * 60000) prox = fecharPomodoro(s) || prox
    }
    gravar({ ...s, rodando: false, inicio: 0, pausadoEm: 0, contaDesde: 0, terminou: s.fase, terminouEm: Date.now(), proxPomo: prox })
  },
  /** Para tudo (sem próximo passo). */
  parar() { const s = ler(); contabilizar(s); pararAlarme(); cancelarAviso(); gravar({ ...s, rodando: false, inicio: 0, pausadoEm: 0, contaDesde: 0, terminou: null, pomo: null, proxPomo: null }) },
  /** Silencia o alarme sem escolher ainda. */
  silenciar() { pararAlarme() },
}

/** Estado vivo do timer. Só a instância “principal” (uma por app) encerra as fases e avisa. */
export function useTimer(_proximaTarefa, principal = false) {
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
          // Se o app ficou fechado muito tempo, o aviso do servidor já tocou: só registra o fim.
          terminar(cur, fim, Date.now() - fim < 60000)
        }
      }
      tick((n) => n + 1)
    }, 1000)
    return () => { window.removeEventListener('foco-timer', at); window.removeEventListener('storage', at); clearInterval(id) }
  }, [principal])
  return { ...s, resta: restante(s), corrido: decorrido(s) }
}
