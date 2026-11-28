// Cronômetro 30 + 10. O estado fica no aparelho (localStorage) e usa horários absolutos,
// então continua certo se a tela bloquear ou se você trocar de página.
import { useEffect, useState } from 'react'

const CHAVE = 'foco.timer'
const PADRAO = { rodando: false, fase: 'trabalho', inicio: 0, pausadoEm: 0, ciclo: 1, trab: 30, casa: 10 }
let audio = null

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
export const mmss = (ms) => { const t = Math.ceil(ms / 1000); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') }

function som() {
  try {
    if (!audio) return
    const notas = [660, 880, 660]
    notas.forEach((f, i) => {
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

export const acoes = {
  comecar(trab, casa) {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume() } catch { /* sem som */ }
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission() } catch { /* sem notificação */ }
    const s = ler()
    gravar({ ...s, rodando: true, fase: 'trabalho', inicio: Date.now(), pausadoEm: 0, ciclo: 1, trab: trab || s.trab, casa: casa || s.casa })
  },
  pausar() { const s = ler(); if (s.rodando && !s.pausadoEm) gravar({ ...s, pausadoEm: Date.now() }) },
  continuar() {
    const s = ler()
    try { audio && audio.resume() } catch { /* sem som */ }
    if (s.pausadoEm) gravar({ ...s, inicio: s.inicio + (Date.now() - s.pausadoEm), pausadoEm: 0 })
  },
  pular() { const s = ler(); gravar(proxima(s, Date.now())) },
  parar() { gravar({ ...ler(), rodando: false, inicio: 0, pausadoEm: 0 }) },
  ajustar(trab, casa) { const s = ler(); gravar({ ...s, trab, casa }) },
}
function proxima(s, agora) {
  return s.fase === 'trabalho'
    ? { ...s, fase: 'casa', inicio: agora, pausadoEm: 0 }
    : { ...s, fase: 'trabalho', inicio: agora, pausadoEm: 0, ciclo: s.ciclo + 1 }
}

/** Estado vivo do cronômetro; troca de fase sozinho quando o tempo acaba. */
export function useTimer(proximaTarefa) {
  const [s, setS] = useState(ler)
  const [, tick] = useState(0)
  useEffect(() => {
    const at = () => setS(ler())
    window.addEventListener('foco-timer', at)
    window.addEventListener('storage', at)
    const id = setInterval(() => {
      const cur = ler()
      if (cur.rodando && !cur.pausadoEm && restante(cur) <= 0) {
        const fim = cur.inicio + duracao(cur)
        const nova = proxima(cur, Math.max(fim, Date.now() - 1000))
        gravar(nova)
        if (cur.fase === 'trabalho') avisar('Hora da pausa de ' + cur.casa + ' min', proximaTarefa ? 'Próxima: ' + proximaTarefa : 'Levante, respire e cuide da casa.')
        else avisar('De volta ao trabalho', cur.trab + ' minutos de foco.')
      }
      tick((n) => n + 1)
    }, 1000)
    return () => { window.removeEventListener('foco-timer', at); window.removeEventListener('storage', at); clearInterval(id) }
  }, [proximaTarefa])
  return { ...s, resta: restante(s) }
}
