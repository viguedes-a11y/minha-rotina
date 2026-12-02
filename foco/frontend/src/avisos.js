// Avisos no celular (Web Push): o servidor manda uma notificação quando o timer termina,
// mesmo com a tela bloqueada. No iPhone funciona com o Foco adicionado à tela de início.
import { getToken } from './api'

const cab = () => ({ Authorization: 'Bearer ' + getToken(), 'Content-Type': 'application/json' })
const ligados = () => { try { return localStorage.getItem('foco.avisos') === '1' } catch { return false } }

export const suportaAvisos = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const instaladoNaTela = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true

/** 'ligados' | 'desligados' | 'bloqueados' | 'instalar' (iPhone fora da tela de início) | 'sem-suporte' */
export function estadoAvisos() {
  if (ehIOS() && !instaladoNaTela()) return 'instalar'
  if (!suportaAvisos()) return 'sem-suporte'
  if (Notification.permission === 'denied') return 'bloqueados'
  return Notification.permission === 'granted' && ligados() ? 'ligados' : 'desligados'
}

const chaveB = (b64) => { const p = '='.repeat((4 - (b64.length % 4)) % 4); const s = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...s].map((c) => c.charCodeAt(0))) }

/** Pede permissão e assina os avisos deste aparelho. */
export async function ligarAvisos() {
  const est = estadoAvisos()
  if (est === 'instalar' || est === 'sem-suporte') return est
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'bloqueados'
  const reg = await navigator.serviceWorker.ready
  const { chave } = await (await fetch('/api/push/chave', { headers: cab() })).json()
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveB(chave) })
  const r = await fetch('/api/push/assinar', { method: 'POST', headers: cab(), body: JSON.stringify({ assinatura: sub.toJSON() }) })
  if (!r.ok) throw new Error('Não consegui ligar os avisos.')
  try { localStorage.setItem('foco.avisos', '1') } catch { /* sem armazenamento */ }
  return 'ligados'
}

export async function testarAvisos() {
  const r = await fetch('/api/push/teste', { method: 'POST', headers: cab() })
  return r.ok ? (await r.json()).enviados : 0
}

/** Agenda o aviso de fim do timer (um por vez: o novo substitui o anterior). */
export function agendarAviso(quando, titulo, texto) {
  if (!ligados()) return
  fetch('/api/push/agendar', { method: 'POST', headers: cab(), body: JSON.stringify({ id: 'timer', quando, titulo, texto }) }).catch(() => {})
}
export function cancelarAviso() {
  if (!ligados()) return
  fetch('/api/push/agendar/timer', { method: 'DELETE', headers: cab() }).catch(() => {})
}

/** Desliga os avisos neste aparelho (para de agendar notificações). */
export function desligarAvisos() {
  cancelarAviso()
  try { localStorage.setItem('foco.avisos', '0') } catch { /* sem armazenamento */ }
}
