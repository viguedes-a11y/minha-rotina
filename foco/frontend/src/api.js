const CHAVE = 'foco.token'

export function getToken() {
  try { return localStorage.getItem(CHAVE) || '' } catch { return '' }
}
export function setToken(t) {
  try { t ? localStorage.setItem(CHAVE, t) : localStorage.removeItem(CHAVE) } catch { /* sem armazenamento */ }
}

export class NaoAutorizado extends Error {}

async function req(metodo, url, corpo, extra = {}) {
  const headers = { Authorization: 'Bearer ' + getToken(), ...(extra.headers || {}) }
  let body = corpo
  if (corpo !== undefined && !(corpo instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(corpo)
  }
  const r = await fetch(url, { method: metodo, headers, body })
  if (r.status === 401) throw new NaoAutorizado('Entre com sua senha.')
  if (!r.ok) {
    let msg = 'Não consegui falar com o servidor.'
    try { msg = (await r.json()).detail || msg } catch { /* resposta sem JSON */ }
    throw new Error(msg)
  }
  return r.json()
}

export const api = {
  login: async (senha) => {
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha }) })
    if (!r.ok) {
      let msg = 'Não consegui entrar.'
      try { msg = (await r.json()).detail || msg } catch { /* sem JSON */ }
      throw new Error(msg)
    }
    return (await r.json()).token
  },
  tudo: () => req('GET', '/api/tudo'),
  criar: (tipo, dados) => req('POST', `/api/r/${tipo}`, dados),
  mudar: (tipo, id, dados) => req('PATCH', `/api/r/${tipo}/${encodeURIComponent(id)}`, dados),
  remover: (tipo, id) => req('DELETE', `/api/r/${tipo}/${encodeURIComponent(id)}`),
  lote: (ops) => req('POST', '/api/lote', ops),
  foto: (blob) => { const f = new FormData(); f.append('arquivo', blob, 'foto.jpg'); return req('POST', '/api/fotos', f) },
  importar: (dados) => req('POST', '/api/importar', dados),
}

/** Endereço de imagem pronto para <img>: fotos enviadas levam o login junto. */
export function fotoUrl(u) {
  if (!u) return ''
  if (u.startsWith('/api/fotos/')) return u + '?t=' + encodeURIComponent(getToken())
  if (u.startsWith('/fotos/') || u.startsWith('https://')) return u
  return ''
}
