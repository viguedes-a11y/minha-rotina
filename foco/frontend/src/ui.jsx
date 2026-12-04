import { useEffect, useRef, useState } from 'react'
import { useStore } from './store'
import { fotoUrl } from './api'
import { FormRecado } from './recados'
import { AREAS, DSEM3, MESES, addD, curto, hoje, segunda, reduzirImagem, feitaEm, porOrdem, fmtMin, somaEstimativa, tarefasDoDia, hhmm, novoId, arvoreProjetos, textoRepeticao, nomeDiaSemana } from './util'

export const I = {
  lista: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/></svg>',
  recado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l1 2h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h2z"/><path d="M9 12l2 2 4-4"/><path d="M9 17h6"/></svg>',
  receita: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M9 7c0-1.5 1-2 1-3M13 7c0-1.5 1-2 1-3"/></svg>',
  compras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h2l2 10h10l2-7H7.2"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/></svg>',
  casa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  hoje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  semana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  projetos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
  ciclo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5H12z" fill="currentColor" stroke="none" opacity=".3"/></svg>',
  visao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 19l6-9 4 5 3-4 5 8z"/><circle cx="17" cy="6" r="2"/></svg>',
  habitos: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="4.5" height="4.5" rx="1.2"/><rect x="9.75" y="4" width="4.5" height="4.5" rx="1.2" opacity=".4"/><rect x="15.5" y="4" width="4.5" height="4.5" rx="1.2"/><rect x="4" y="9.75" width="4.5" height="4.5" rx="1.2" opacity=".4"/><rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1.2"/><rect x="15.5" y="9.75" width="4.5" height="4.5" rx="1.2"/><rect x="4" y="15.5" width="4.5" height="4.5" rx="1.2"/><rect x="9.75" y="15.5" width="4.5" height="4.5" rx="1.2" opacity=".4"/></svg>',
  revisao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/></svg>',
  entrada: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3.5 13.5l2.5-8h12l2.5 8v5h-17z"/><path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5"/></svg>',
  ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  starO: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10l6 6 6-6"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M6.5 10.5h11M9 15h6M10.5 19.5h3"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6l6 6-6 6"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.6M10 3h4M12 3v2.5"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/></svg>',
}

export const CORES = ['#7fa36b', '#d08159', '#5f8fb4', '#a07cc0', '#d4a637', '#cf6f86', '#4fa29a', '#8a9a3d', '#8c5a7c', '#b5773f', '#64748b', '#e08e6d']
export const corVars = (c) => (c ? { '--c': c, '--t': `color-mix(in srgb, ${c} 32%, var(--surface))`, '--d': `color-mix(in srgb, ${c} 72%, var(--ink))` } : undefined)
/** Cor de um bloco: a do projeto ligado a ele, se houver; senão fica a cor da área (pela classe). */
export const corBloco = (b, um) => { const p = b && b.projetoId ? um('projeto', b.projetoId) : null; return p && p.cor ? corVars(p.cor) : undefined }

export function SeletorCor({ valor, onChange }) {
  return (
    <div className="cores" role="radiogroup" aria-label="Cor">
      {CORES.map((c) => <button key={c} type="button" className="cor" style={{ background: c }} aria-pressed={valor === c} aria-label={'Cor ' + c} onClick={() => onChange(c)} />)}
      <button type="button" className="cor nenhuma" aria-pressed={!valor} aria-label="Sem cor (usar a da área)" onClick={() => onChange('')}>×</button>
    </div>
  )
}

/** Escolha do que o bloco é: um projeto (pega a cor do projeto) ou só uma área. Valor: 'p:<id>' | área | 'neutro' | ''. */
export function OpcoesBloco({ valor, onChange, id }) {
  const { lista } = useStore()
  const ps = lista('projeto').filter((p) => p.estado === 'ativo').sort(porOrdem)
  return (
    <select id={id} value={valor} onChange={(e) => onChange(e.target.value)} aria-label="Projeto do bloco">
      <optgroup label="Projetos">{ps.map((p) => <option key={p.id} value={'p:' + p.id}>{p.nome}</option>)}</optgroup>
      <optgroup label="Sem projeto"><option value="rotina">Refeições e rotina</option><option value="recados">Entrada</option>{Object.entries(AREAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="neutro">Geral</option><option value="">Pausa / descanso</option></optgroup>
    </select>
  )
}
export const valorBloco = (b) => (b.projetoId ? 'p:' + b.projetoId : b.area || '')
export const nomeCurto = (p) => (p && p.nome ? p.nome.split(/[:—]/)[0].trim() : '')
export function lerValorBloco(v, um, nomeAtual) {
  if (v.startsWith('p:')) { const p = um('projeto', v.slice(2)); const r = { projetoId: v.slice(2), area: (p && p.area) || 'neutro' }; if (!nomeAtual || nomeAtual === 'Novo bloco') r.nome = nomeCurto(p); return r }
  const r = { projetoId: '', area: v || null }
  if (v === 'recados' && (!nomeAtual || nomeAtual === 'Novo bloco')) r.nome = 'Entrada'
  return r
}

export function Ico({ n, s }) {
  const html = s ? I[n].replace('<svg', `<svg width="${s}" height="${s}"`) : I[n]
  return <span style={{ display: 'inline-flex' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
}

export function Lavanda() {
  const pts = [[33, 10], [35, 15], [32, 19], [34, 24], [31, 28], [49, 21], [46, 25], [48, 30], [44, 33], [46, 38], [40, 34], [42, 39], [39, 43]]
  return (
    <svg className="lav" viewBox="0 0 62 72" fill="none" aria-hidden="true">
      <path d="M20 70C22 50 26 30 34 8M30 70c2-18 8-34 20-50M38 70c-2-14-2-26 2-38" stroke="var(--fin)" strokeWidth="1.6" strokeLinecap="round" />
      {pts.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3.2" ry="2.1" transform={`rotate(${i % 2 ? -30 : 30} ${x} ${y})`} fill="var(--cresc)" opacity={0.55 + ((i * 37) % 40) / 100} />)}
    </svg>
  )
}

export function Seg({ itens, valor, onChange }) {
  return (
    <div className="seg" role="group">
      {itens.map(([k, l]) => <button key={k} type="button" aria-pressed={valor === k} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  )
}

export const Tag = ({ a, children }) => <span className={`tag a-${a || 'neutro'}`}>{children || AREAS[a] || 'Avulsa'}</span>
export const Bar = ({ v, a }) => <div className={`bar a-${a || 'neutro'}`}><i style={{ width: Math.max(0, Math.min(100, v || 0)) + '%' }} /></div>

export function Head({ eyebrow, titulo, q, botoes, onMapa, foto }) {
  const txt = <div className="txt">{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{titulo}</h1>{q && <p className="q">{q}</p>}</div>
  const btns = <div className="hbtns">{botoes}<button className="rbtn only-m" onClick={onMapa} aria-label="Abrir mapa e outras telas"><Ico n="map" /></button></div>
  // Com foto: o nome e o subtítulo ficam sobre a imagem, embaixo à esquerda.
  if (foto) return <header className="head head-foto"><CapaPagina {...(typeof foto === 'string' ? { chave: foto } : foto)}>{txt}</CapaPagina>{btns}</header>
  return <header className="head">{txt}{btns}</header>
}

/* ---------- fotos das páginas (as mesmas das bolinhas de Hoje e do menu) ---------- */
export const FOTO_PADRAO = {
  hoje: '/fotos/flores.jpg', semana: '/fotos/cafe.jpg', projetos: '/fotos/notas.jpg', visao: '/fotos/casa.jpg', ciclo: '/fotos/planner.jpg',
  padroes: '/fotos/vela.jpg', habitos: '/fotos/vasos.jpg', revisao: '/fotos/caneta.jpg', entrada: '/fotos/cha.jpg', recados: '/fotos/diario.jpg',
  refeicoes: '/fotos/salada.jpg', compras: '/fotos/mesa.jpg', listas: '/fotos/livros.jpg', casa: '/fotos/sala.jpg', pausas: '/fotos/lavanda.jpg',
  insights: '/fotos/escrita.jpg', subir: '/fotos/escada.jpg',
  // Faixas das seções de Hoje
  'sec-recados': '/fotos/diario.jpg', 'sec-10min': '/fotos/lavanda.jpg', 'sec-habitos': '/fotos/vasos.jpg', 'sec-lembrete': '/fotos/vela.jpg',
  'sec-marcos': '/fotos/flores.jpg', 'sec-refeicoes': '/fotos/salada.jpg', 'sec-sessoes': '/fotos/caneta.jpg', 'sec-tempo': '/fotos/planner.jpg',
  'sec-semana': '/fotos/cafe.jpg', 'sec-proximos': '/fotos/notas.jpg', 'sec-revisao': '/fotos/escrita.jpg',
}
export function useFotoPagina() {
  const { um, mudar, criar } = useStore()
  const cfg = um('config', 'fotos-paginas')
  const fotos = (cfg && cfg.fotos) || {}
  return {
    de: (k) => fotos[k] || FOTO_PADRAO[k] || '',
    temFoto: (k) => !!fotos[k],
    salvar: (k, url) => (cfg ? mudar('config', 'fotos-paginas', { fotos: { ...fotos, [k]: url } }) : criar('config', { id: 'fotos-paginas', fotos: { [k]: url } })),
  }
}
/** Título de seção com uma faixa de foto clarinha atrás (lápis pequeno troca a foto). */
export function SecFoto({ chave, children }) {
  const { de, salvar } = useFotoPagina()
  return (
    <div className="sec-foto">
      <Img src={de(chave)} />
      {children}
      <span className="sec-foto-l"><FotoBotao icone rotulo="Trocar a foto desta seção" onFoto={(u) => salvar(chave, u)} /></span>
    </div>
  )
}

/** Faixa de foto no alto da página; o lápis troca a foto (e a bolinha de Hoje muda junto). */
export function CapaPagina({ chave, baixa, children, src, onFoto, onLapis }) {
  const { de, salvar } = useFotoPagina()
  return (
    <div className={'pg-capa' + (baixa ? ' baixa' : '') + (children ? ' com-txt' : '')}>
      <Img src={src || de(chave)} />
      {children && <div className="pg-capa-txt">{children}</div>}
      <span className="pg-capa-l">{onLapis
        ? <button type="button" className="swap mini" onClick={onLapis} aria-label="Editar a foto e as metas da semana" title="Editar"><Ico n="pen" s={12} /></button>
        : <FotoBotao icone rotulo="Trocar a foto" onFoto={(u) => (onFoto ? onFoto(u) : salvar(chave, u))} />}</span>
    </div>
  )
}

export function Sheet({ titulo, onFechar, children, largo, alto }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onFechar])
  return (
    <div className="sheet-bg" onClick={(e) => { if (e.target === e.currentTarget) onFechar() }}>
      <div className={'sheet' + (alto ? ' alto' : '')} role="dialog" aria-modal="true" aria-label={titulo} style={largo ? { maxWidth: 680 } : undefined}>
        <div className="grab" />
        <div className="sh"><h3 style={{ fontSize: 24 }}>{titulo}</h3><button className="btn sm" onClick={onFechar}>Fechar</button></div>
        {children}
      </div>
    </div>
  )
}

/* Confirmação dentro da página (sem janelas do navegador). */
export function Confirmar({ texto, sim = 'Excluir', onSim, onNao }) {
  return (
    <Sheet titulo="Tem certeza?" onFechar={onNao}>
      <p className="muted">{texto}</p>
      <div className="navrow"><button className="btn" onClick={onNao}>Cancelar</button><button className="btn pri" onClick={onSim}>{sim}</button></div>
    </Sheet>
  )
}

export function FotoBotao({ onFoto, rotulo = 'Trocar foto', estilo, icone }) {
  const { enviarFoto, toast } = useStore()
  const [enviando, setEnviando] = useState(false)
  const ref = useRef(null)
  async function escolher(e) {
    const f = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!f) return
    setEnviando(true)
    toast('Enviando foto…')
    const blob = await reduzirImagem(f)
    const r = await enviarFoto(blob)
    setEnviando(false)
    if (r && r.url) { onFoto(r.url); toast('Foto salva') }
  }
  return (
    <label className={icone ? 'swap mini' : 'swap'} style={estilo} title={rotulo} aria-label={rotulo}>
      {icone ? <Ico n="pen" s={12} /> : <><Ico n="camera" /><span>{enviando ? 'Enviando…' : rotulo}</span></>}
      <input ref={ref} type="file" accept="image/*" onChange={escolher} disabled={enviando} />
    </label>
  )
}

export const Img = ({ src, ...p }) => (fotoUrl(src) ? <img src={fotoUrl(src)} alt="" loading="lazy" {...p} /> : null)

/* ---------- tarefas ---------- */
export function useTarefa() {
  const { mudar, lote, lista, toast } = useStore()
  return {
    alternar(t, data) {
      // Tarefa de compras: ao concluir, os itens da lista ficam comprados.
      if (!t.recorrencia && !t.feita && (t.compraIds || []).length) {
        const ids = new Set(t.compraIds)
        const ops = lista('compra').filter((c) => ids.has(c.id) && !c.comprado).map((c) => ({ op: 'mudar', tipo: 'compra', id: c.id, dados: { comprado: true } }))
        if (ops.length) { lote(ops); toast(ops.length + ' itens marcados como comprados') }
      }
      if (t.recorrencia) {
        const c = new Set(t.concluidas || [])
        c.has(data) ? c.delete(data) : c.add(data)
        mudar('tarefa', t.id, { concluidas: [...c].sort().slice(-400) })
      } else {
        mudar('tarefa', t.id, { feita: !t.feita, feitaEm: !t.feita ? new Date().toISOString() : null })
        // Concluída sem timer hoje: pergunta quanto tempo levou (para as horas contarem).
        const d = new Date(), hj = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
        if (!t.feita && !t.conta && !lista('sessao').some((x) => x.tarefaId === t.id && x.data === hj)) window.dispatchEvent(new CustomEvent('foco-quanto-tempo', { detail: { id: t.id } }))
      }
    },
    prioridade(t, todasDoDia) {
      if (!t.prioridade && todasDoDia.filter((x) => x.prioridade && !x.recorrencia).length >= 3) {
        toast('Você já tem 3 prioridades. Tire uma para incluir outra.')
        return
      }
      mudar('tarefa', t.id, { prioridade: !t.prioridade })
    },
  }
}

export function TaskRow({ t, data, estrela, todasDoDia, onAbrir, mostrarAtraso, extra, semTag }) {
  const { um } = useStore()
  const { alternar, prioridade } = useTarefa()
  const p = t.projetoId ? um('projeto', t.projetoId) : null
  const a = (p && p.area) || t.area || 'neutro'
  const feita = feitaEm(t, data)
  const atras = mostrarAtraso && !t.recorrencia && t.data && t.data < hoje() && !t.feita
  const subs = t.subtarefas || []
  return (
    <li className={`task a-${a} ${feita ? 'done' : ''}`} style={p && p.cor ? corVars(p.cor) : undefined}>
      <button className="chk" aria-pressed={feita} aria-label={'Concluir: ' + t.titulo} onClick={() => alternar(t, data)} dangerouslySetInnerHTML={{ __html: I.check }} />
      <div className="tt">
        <button className="tlink tn" onClick={() => onAbrir && onAbrir(t)}>{t.titulo}</button>
        {(t.descricao || t.notas) && <span className="tdesc">{t.descricao || t.notas}</span>}
        <span className="meta">
          {t.prio > 0 && <span className={'prio-tag p' + t.prio} title={'Prioridade ' + t.prio}>P{t.prio}</span>}
          {!semTag && <Tag a={a}>{p ? p.nome.split(/[:—]/)[0].trim() : t.comodo || null}</Tag>}
          {(t.outrosProjetos || []).length > 0 && <span title={(t.outrosProjetos || []).map((id) => (um('projeto', id) || {}).nome).filter(Boolean).join(', ')}>+ {(t.outrosProjetos || []).map((id) => nomeCurto(um('projeto', id))).filter(Boolean).join(', ')}</span>}
          {t.prazo && !t.feita && <span className={'prazo-tag' + (t.prazo < hoje() ? ' atrasado' : t.prazo <= addD(hoje(), 2) ? ' perto' : '')}>até {curto(t.prazo)}</span>}
          {t.recorrencia && <span>↻ recorrente</span>}
          {(t.estimativa > 0 || t.tempoGasto > 0) && <span>⏱ {t.tempoGasto > 0 ? fmtMin(t.tempoGasto) + (t.estimativa > 0 ? ' de ' + fmtMin(t.estimativa) : ' trabalhados') : fmtMin(t.estimativa)}</span>}
          {subs.length > 0 && <span>☰ {subs.filter((s) => s.f).length}/{subs.length}</span>}
          {(t.fotos || []).length > 0 && <FotoRapida src={t.fotos[0]} n={t.fotos.length} />}
          {atras && <span>era para {DSEM3[new Date(t.data + 'T12:00').getDay()].toLowerCase()}, {curto(t.data)}</span>}
        </span>
      </div>
      <div className="side-act">
        {extra}
        {estrela && !t.recorrencia && (
          <button className={`iconbtn ${t.prioridade ? 'on' : ''}`} onClick={() => prioridade(t, todasDoDia || [])} aria-label={t.prioridade ? 'Tirar das prioridades' : 'Tornar prioridade'} title={t.prioridade ? 'Tirar das prioridades' : 'Tornar prioridade'}>
            <Ico n={t.prioridade ? 'star' : 'starO'} />
          </button>
        )}
      </div>
    </li>
  )
}

export function OpcoesProjeto({ valor, onChange, id }) {
  const { lista } = useStore()
  const ps = arvoreProjetos(lista('projeto'), (p) => p.estado !== 'concluido')
  return (
    <select id={id} value={valor || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">Sem projeto</option>
      {ps.map(({ p, nivel }) => <option key={p.id} value={p.id}>{'\u00a0\u00a0\u00a0'.repeat(nivel)}{nivel ? '↳ ' : ''}{p.nome}{p.estado !== 'ativo' ? ` (${p.estado})` : ''}</option>)}
    </select>
  )
}

const QUANDO = [['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Esta semana'], ['data', 'Escolher dia'], ['planejar', 'Planejar depois'], ['entrada', 'Caixa de entrada']]
const ESTIMATIVAS = [10, 15, 20, 30, 45, 60, 90, 120, 180, 240]

export function Estimativa({ valor, onChange }) {
  // Caixa de seleção: sem tempo, os tempos mais comuns e “outro” (digitar os minutos).
  const v = +valor || 0
  const [livre, setLivre] = useState(!!v && !ESTIMATIVAS.includes(v))
  return (
    <div className="est-sel">
      <select value={livre ? 'outro' : String(v)} onChange={(e) => { const x = e.target.value; if (x === 'outro') { setLivre(true) } else { setLivre(false); onChange(+x) } }} aria-label="Quanto tempo vai levar">
        <option value="0">Sem tempo definido</option>
        {ESTIMATIVAS.map((m) => <option key={m} value={m}>{fmtMin(m)}</option>)}
        <option value="outro">Outro…</option>
      </select>
      {livre && <input type="number" inputMode="numeric" min="5" step="5" value={v || ''} onChange={(e) => onChange(+e.target.value)} aria-label="Minutos" placeholder="min" autoFocus />}
    </div>
  )
}

/** Lista de tópicos (checklist): título com um + ao lado; o campo só aparece ao tocar no +. */
export function Topicos({ lista, onChange, rotulo = 'Lista de tópicos' }) {
  const [nova, setNova] = useState('')
  const [abrir, setAbrir] = useState(false)
  const add = () => { if (nova.trim()) { onChange([...lista, { t: nova.trim(), f: false }]); setNova('') } }
  return (
    <>
      <div className="top-cab"><label>{rotulo}</label><button type="button" className="iconbtn top-mais" onClick={() => setAbrir(true)} aria-label={'Incluir em ' + rotulo.toLowerCase()} title="Incluir"><Ico n="plus" s={14} /></button></div>
      <ul className="subtasks">{lista.map((s, i) => (
        <li key={i}><input type="checkbox" checked={!!s.f} onChange={() => onChange(lista.map((x, j) => (j === i ? { ...x, f: !x.f } : x)))} aria-label={'Concluir: ' + s.t} />
          <span style={{ flex: 1, textDecoration: s.f ? 'line-through' : 'none' }}>{s.t}</span>
          <button type="button" className="iconbtn" onClick={() => onChange(lista.filter((_, j) => j !== i))} aria-label="Remover tópico"><Ico n="trash" s={15} /></button></li>
      ))}</ul>
      {abrir && <input type="text" autoFocus className="top-nova" value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Escreva e toque em Enter" aria-label="Novo tópico"
        onBlur={() => { add(); setAbrir(false) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />}
    </>
  )
}

/** Fotos de uma tarefa (ex.: QR code de uma devolução). Tocar abre em tela cheia. */
export function Fotos({ lista, onChange }) {
  const [ver, setVer] = useState(null)
  return (
    <div className="fotos-t">
      {lista.map((u, i) => <div key={i} className="ft"><button type="button" className="ft-ver" onClick={() => setVer(u)} aria-label="Ver foto em tela cheia"><Img src={u} /></button><button type="button" className="iconbtn" onClick={() => onChange(lista.filter((_, j) => j !== i))} aria-label="Remover foto"><Ico n="trash" s={14} /></button></div>)}
      <FotoBotao rotulo={lista.length ? 'Mais uma foto' : 'Anexar foto'} onFoto={(u) => onChange([...lista, u])} estilo={{ border: '1px solid var(--line)', alignSelf: 'center' }} />
      {ver && <VerFoto src={ver} onFechar={() => setVer(null)} />}
    </div>
  )
}

/** Foto em tela cheia, fundo branco (bom para mostrar código de barras ou QR code). Toque para fechar. */
export function VerFoto({ src, onFechar }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onFechar() }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k) }, [onFechar])
  return (
    <div className="ver-foto" role="dialog" aria-label="Foto" onClick={onFechar}>
      <img src={fotoUrl(src)} alt="" />
      <span className="ver-foto-x">toque para fechar</span>
    </div>
  )
}

/** “Quando”: um botão que abre atalhos rápidos e um calendário do mês (ocupa pouco espaço fechado). */
export function SeletorQuando({ quando, data, onChange, opcoes = QUANDO }) {
  const [aberto, setAberto] = useState(false)
  const [mes, setMes] = useState(() => (data || hoje()).slice(0, 7))
  const popRef = useRef(null)
  useEffect(() => { if (aberto && popRef.current && popRef.current.scrollIntoView) popRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [aberto])
  const [y, m] = mes.split('-').map(Number)
  const primeiro = new Date(y, m - 1, 1)
  const vazio = (primeiro.getDay() + 6) % 7
  const nDias = new Date(y, m, 0).getDate()
  const dias = Array.from({ length: nDias }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`)
  const mudaMes = (d) => { const x = new Date(y, m - 1 + d, 1); setMes(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')) }
  const nomeDia = (d) => `${DSEM3[new Date(d + 'T12:00').getDay()]}, ${curto(d)}`
  const rotulo = quando === 'data' ? nomeDia(data) : ((opcoes.find(([k]) => k === quando) || [])[1] || 'Escolher')
  const sel = quando === 'hoje' ? hoje() : quando === 'amanha' ? addD(hoje(), 1) : quando === 'data' ? data : ''
  function escolherDia(d) {
    if (d === hoje() && opcoes.some(([k]) => k === 'hoje')) onChange('hoje', d)
    else if (d === addD(hoje(), 1) && opcoes.some(([k]) => k === 'amanha')) onChange('amanha', d)
    else onChange('data', d)
    setAberto(false)
  }
  return (
    <div className="quando">
      <button type="button" className="quando-btn" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <Ico n="cal" s={15} /><span>{rotulo}</span><Ico n={aberto ? 'up' : 'down'} s={13} /></button>
      {aberto && (
        <div className="quando-pop" ref={popRef}>
          <div className="chips">{opcoes.filter(([k]) => k !== 'data').map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={quando === k} onClick={() => { onChange(k, data); setAberto(false) }}>{l}</button>)}</div>
          <div className="cal-mini">
            <div className="cal-cab"><button type="button" className="iconbtn" onClick={() => mudaMes(-1)} aria-label="Mês anterior"><Ico n="left" s={14} /></button>
              <b>{MESES[m - 1]} {y}</b>
              <button type="button" className="iconbtn" onClick={() => mudaMes(1)} aria-label="Próximo mês"><Ico n="right" s={14} /></button></div>
            <div className="cal-grade">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => <span key={'h' + i} className="cal-h">{l}</span>)}
              {Array.from({ length: vazio }, (_, i) => <span key={'v' + i} />)}
              {dias.map((d) => <button type="button" key={d} className={'cal-d' + (d === hoje() ? ' hoje' : '') + (d < hoje() ? ' passado' : '')} aria-pressed={d === sel} onClick={() => escolherDia(d)} aria-label={nomeDia(d)}>{Number(d.slice(8))}</button>)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Ligar a tarefa a outros projetos além do principal (a tarefa não se duplica). */
export function OutrosProjetos({ principal, valor = [], onChange }) {
  const { lista, um } = useStore()
  const ps = arvoreProjetos(lista('projeto'), (p) => p.estado !== 'concluido').filter(({ p }) => p.id !== principal && !valor.includes(p.id))
  return (
    <div className="outros-proj">
      {valor.map((id) => { const p = um('projeto', id); return p ? <span key={id} className="chip on-x" style={p.cor ? corVars(p.cor) : undefined}><i className="dot" style={{ background: 'var(--c, var(--brand))' }} />{nomeCurto(p) || p.nome}<button type="button" onClick={() => onChange(valor.filter((x) => x !== id))} aria-label={'Tirar ' + p.nome}>×</button></span> : null })}
      {principal && ps.length > 0 && (
        <select value="" onChange={(e) => e.target.value && onChange([...valor, e.target.value])} aria-label="Ligar a outro projeto" className="sel-mini">
          <option value="">+ outro projeto</option>
          {ps.map(({ p, nivel }) => <option key={p.id} value={p.id}>{'\u00a0\u00a0\u00a0'.repeat(nivel)}{nivel ? '↳ ' : ''}{p.nome}</option>)}
        </select>)}
    </div>
  )
}

/** Prioridade (1 = mais alta … 5 = mais baixa) e data limite. */
export function PrioPrazo({ prio, prazo, onPrio, onPrazo, semPrazo }) {
  return (
    <div className="prio-prazo">
      <div className="field" style={{ marginBottom: 0 }}><label>Prioridade <span className="small muted" style={{ fontWeight: 400 }}>1 = mais alta</span></label>
        <div className="chips">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={'chip prio-chip p' + n} aria-pressed={prio === n} onClick={() => onPrio(prio === n ? 0 : n)}>{n}</button>)}</div></div>
      {!semPrazo && <div className="field" style={{ marginBottom: 0 }}><label htmlFor="pp-z">Data limite</label>
        <div className="inline"><input type="date" id="pp-z" value={prazo || ''} onChange={(e) => onPrazo(e.target.value)} style={{ maxWidth: 170 }} />
          {prazo && <button type="button" className="btn sm" onClick={() => onPrazo('')}>Sem prazo</button>}</div></div>}
    </div>
  )
}

export function NovaTarefa({ onFechar, padrao = {} }) {
  const { criar, toast } = useStore()
  const [titulo, setTitulo] = useState(padrao.titulo || '')
  const [proj, setProj] = useState(padrao.projetoId || '')
  const [quando, setQuando] = useState(padrao.quando || 'hoje')
  const [data, setData] = useState(padrao.data || hoje())
  const [pri, setPri] = useState(false)
  const [est, setEst] = useState(0)
  const [mais, setMais] = useState(!!(padrao.descricao || (padrao.topicos || []).length || (padrao.fotos || []).length))
  const [desc, setDesc] = useState(padrao.descricao || '')
  const [topicos, setTopicos] = useState(padrao.topicos || [])
  const [fotos, setFotos] = useState(padrao.fotos || [])
  const [tipo, setTipo] = useState(padrao.tipo || 'tarefa')
  const [outros, setOutros] = useState([])
  const [prioN, setPrioN] = useState(0)
  const [prazo, setPrazo] = useState('')
  // Aberta de dentro de um projeto: o projeto já está subentendido; só escolhe o subprojeto.
  const { lista: listaP } = useStore()
  const fixo = padrao.projetoFixo ? listaP('projeto').find((x) => x.id === padrao.projetoId) : null
  // Todos os subprojetos abaixo deste (em qualquer nível), com o caminho no nome.
  const subsFixo = fixo ? (() => { const out = []; const desce = (pid, pre) => { for (const x of listaP('projeto').filter((y) => y.paiId === pid && y.estado !== 'concluido').sort(porOrdem)) { if (out.length > 100) return; out.push({ ...x, rotulo: pre + x.nome }); desce(x.id, pre + x.nome + ' › ') } }; desce(fixo.id, ''); return out })() : []
  function salvar(e) {
    e.preventDefault()
    const t = titulo.trim()
    if (!t) { toast('Escreva o nome da tarefa.'); return }
    const base = { titulo: t, projetoId: proj || '', outrosProjetos: proj ? outros.filter((x) => x !== proj) : [], prio: prioN || 0, prazo: prazo || '', prioridade: pri, feita: false, estimativa: est || 0, descricao: desc.trim(), subtarefas: topicos, fotos, criadoEm: new Date().toISOString() }
    if (quando === 'entrada') Object.assign(base, { entrada: true, data: null })
    else if (quando === 'semana') Object.assign(base, { data: null, semana: segunda(padrao.data || hoje()) })
    else if (quando === 'planejar') Object.assign(base, { data: null, semana: null })
    else Object.assign(base, { data: quando === 'hoje' ? hoje() : quando === 'amanha' ? addD(hoje(), 1) : data })
    const idTarefa = criar('tarefa', base)
    if (padrao.aoCriar) padrao.aoCriar(idTarefa)
    toast(quando === 'entrada' ? 'Guardada na caixa de entrada' : 'Tarefa adicionada')
    onFechar()
  }
  return (
    <Sheet titulo={tipo === 'recado' ? 'Nova entrada' : 'Nova tarefa'} onFechar={onFechar}>
      <div className="toolbar" style={{ marginTop: -4 }}><Seg itens={[['tarefa', 'Tarefa'], ['recado', 'Entrada']]} valor={tipo} onChange={setTipo} />
        {tipo === 'recado' && <span className="small muted">Rápido, sem projeto: ligar, agendar, comprar, pagar.</span>}</div>
      {tipo === 'recado' ? <FormRecado onFeito={onFechar} padrao={{ texto: titulo, quando: padrao.quando === 'hoje' ? 'hoje' : padrao.quando === 'data' ? 'data' : 'sem', data: padrao.data }} /> : (
      <form onSubmit={salvar}>
        <div className="field"><label htmlFor="nt-t">O que precisa ser feito?</label><input type="text" id="nt-t" autoFocus autoComplete="off" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Produção PZ" /></div>
        {!mais ? <button type="button" className="btn sm" style={{ marginBottom: 14 }} onClick={() => setMais(true)}><Ico n="plus" /> Descrição, tópicos e fotos</button> : <>
          <div className="field"><label htmlFor="nt-d">Descrição</label><textarea id="nt-d" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
          <div className="field"><Topicos lista={topicos} onChange={setTopicos} /></div>
          <div className="field"><label>Fotos <span className="small muted" style={{ fontWeight: 400 }}>(ex.: QR code, código de barras)</span></label><Fotos lista={fotos} onChange={setFotos} /></div>
        </>}
        {fixo ? (subsFixo.length > 0 && (
          <div className="field"><label>Subprojeto <span className="small muted" style={{ fontWeight: 400 }}>· em {nomeCurto(fixo)}</span></label>
            <div className="chips">
              <button type="button" className="chip" aria-pressed={proj === fixo.id} onClick={() => setProj(fixo.id)}>Nenhum</button>
              {subsFixo.map((x) => <button type="button" key={x.id} className="chip" aria-pressed={proj === x.id} onClick={() => setProj(x.id)}>{x.rotulo}</button>)}
            </div></div>
        )) : <div className="field"><label htmlFor="nt-p">Projeto</label><OpcoesProjeto id="nt-p" valor={proj} onChange={setProj} /><OutrosProjetos principal={proj} valor={outros} onChange={setOutros} /></div>}
        {fixo && <div className="field" style={{ marginTop: -6 }}><OutrosProjetos principal={proj || fixo.id} valor={outros} onChange={setOutros} /></div>}
        <div className="field"><label>Quanto tempo vai levar?</label><Estimativa valor={est} onChange={setEst} /></div>
        <div className="field"><label>Quando</label><SeletorQuando quando={quando} data={data} onChange={(k, d) => { setQuando(k); if (d) setData(d) }} /></div>
        <PrioPrazo prio={prioN} prazo={prazo} onPrio={setPrioN} onPrazo={setPrazo} />
        {!['entrada', 'planejar'].includes(quando) && <label className="chk-sm" style={{ marginBottom: 12 }}><input type="checkbox" checked={pri} onChange={(e) => setPri(e.target.checked)} /> Prioridade do dia</label>}
        <div className="navrow"><span /><button className="btn pri" type="submit">Adicionar</button></div>
      </form>)}
    </Sheet>
  )
}

export function EditarTarefa({ t, onFechar, comodos, tiposCasa }) {
  // Itens da Casa: escolhem cômodo e tipo; não têm projeto nem repetição (repetir fica na Rotina da casa).
  const ehCasa = !!t.comodo && !t.rotinaCasa
  const semProjeto = ehCasa || !!t.rotinaCasa
  const { mudar, remover } = useStore()
  const [f, setF] = useState(() => ({
    titulo: t.titulo || '', projetoId: t.projetoId || '', data: t.data || '', descricao: t.descricao ?? t.notas ?? '',
    prioridade: !!t.prioridade, subtarefas: t.subtarefas || [], estimativa: t.estimativa || 0, fotos: t.fotos || [],
    outrosProjetos: t.outrosProjetos || [], prio: t.prio || 0, prazo: t.prazo || '',
    rec: t.recorrencia || null, comodo: t.comodo || '', tipoCasa: t.tipoCasa || 'cuidado',
  }))
  const [repetir, setRepetir] = useState(false)
  const [conf, setConf] = useState(false)
  const [colocar, setColocar] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  function patch() {
    const p = { ...(ehCasa ? { comodo: f.comodo, tipoCasa: f.tipoCasa } : {}), titulo: f.titulo.trim() || t.titulo, projetoId: f.projetoId, outrosProjetos: f.projetoId ? f.outrosProjetos.filter((x) => x !== f.projetoId) : [], prio: f.prio || 0, prazo: f.prazo || '', descricao: f.descricao, prioridade: f.prioridade, subtarefas: f.subtarefas, estimativa: f.estimativa || 0, fotos: f.fotos }
    if (!f.rec) {
      Object.assign(p, { recorrencia: null, data: f.data || null })
      if (f.data) Object.assign(p, { semana: null, entrada: false })
    } else {
      Object.assign(p, { recorrencia: f.rec, inicio: f.data || t.inicio || hoje(), data: null, semana: null, entrada: false })
    }
    return p
  }
  function salvar() { mudar('tarefa', t.id, patch()); onFechar() }
  if (conf) return <Confirmar texto={`Excluir “${t.titulo}”?`} onSim={() => { remover('tarefa', t.id); onFechar() }} onNao={() => setConf(false)} />
  if (colocar) return <ColocarNoDia t={{ ...t, ...patch() }} onFechar={onFechar} />
  return (
    <Sheet titulo={ehCasa ? 'Casa' : t.rotinaCasa ? 'Rotina da casa' : 'Tarefa'} onFechar={onFechar}>
      <div className="field"><label htmlFor="et-t">Nome</label><input type="text" id="et-t" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} /></div>
      <div className="datas2">
        <div className="field"><label htmlFor="et-dia">{f.rec ? 'Começa em' : 'Dia'}</label><input type="date" id="et-dia" value={f.data || (f.rec ? t.inicio || hoje() : '')} onChange={(e) => set('data', e.target.value)} /></div>
        <div className="field"><label htmlFor="et-z">Data limite</label><input type="date" id="et-z" value={f.prazo || ''} onChange={(e) => set('prazo', e.target.value)} /></div>
      </div>
      <div className="row-actions" style={{ marginTop: -6, marginBottom: 12 }}>
        {!f.rec && <button type="button" className="btn sm" onClick={() => setColocar(true)}><Ico n="cal" /> Colocar num dia ou bloco</button>}
        {!f.rec && f.data && <button type="button" className="btn sm" onClick={() => set('data', '')}>Tirar do dia</button>}
        {f.prazo && <button type="button" className="btn sm" onClick={() => set('prazo', '')}>Sem prazo</button>}
      </div>
      {ehCasa && (comodos || []).length > 0 && <div className="field"><label htmlFor="et-c">Cômodo</label>
        <select id="et-c" value={f.comodo} onChange={(e) => set('comodo', e.target.value)}>{(comodos.includes(f.comodo) ? comodos : [f.comodo, ...comodos]).filter(Boolean).map((c) => <option key={c} value={c}>{c}</option>)}</select></div>}
      {ehCasa && (tiposCasa || []).length > 0 && <div className="field"><label>Tipo</label>
        <div className="chips">{tiposCasa.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={f.tipoCasa === k} onClick={() => set('tipoCasa', k)}>{l}</button>)}</div></div>}
      {!ehCasa && <div className="field"><label>Repetir</label>
        <button type="button" className="quando-btn" onClick={() => setRepetir(true)}><Ico n="repeat" s={15} /><span>{textoRepeticao(f.rec, f.data || t.inicio || hoje())}</span><Ico n="down" s={13} /></button></div>}
      {repetir && <EscolherRepeticao valor={f.rec} base={f.data || t.inicio || hoje()} onChange={(r) => set('rec', r)} onFechar={() => setRepetir(false)} />}
      <div className="field"><label htmlFor="et-d">Descrição</label><textarea id="et-d" value={f.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="Detalhes, links, o que for útil" /></div>
      <div className="field"><Topicos lista={f.subtarefas} onChange={(v) => set('subtarefas', v)} /></div>
      <div className="field"><label>Quanto tempo vai levar?</label><Estimativa valor={f.estimativa} onChange={(v) => set('estimativa', v)} /></div>
      {!semProjeto && <div className="field"><label htmlFor="et-p">Projeto</label><OpcoesProjeto id="et-p" valor={f.projetoId} onChange={(v) => set('projetoId', v)} /><OutrosProjetos principal={f.projetoId} valor={f.outrosProjetos} onChange={(v) => set('outrosProjetos', v)} /></div>}
      <PrioPrazo prio={f.prio} prazo={f.prazo} onPrio={(v) => set('prio', v)} onPrazo={(v) => set('prazo', v)} semPrazo />
      {!f.rec && <label className="chk-sm" style={{ marginBottom: 14 }}><input type="checkbox" checked={f.prioridade} onChange={(e) => set('prioridade', e.target.checked)} /> Prioridade do dia</label>}
      <div className="field"><label>Fotos</label><Fotos lista={f.fotos} onChange={(v) => set('fotos', v)} /></div>
      <div className="navrow"><button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir</button><button className="btn pri" onClick={salvar}>Salvar</button></div>
    </Sheet>
  )
}

/* Escolher o dia (e o bloco) de uma tarefa, vendo quanto tempo cada dia já tem planejado. */
// Se `t` ainda não tem id (ex.: preparo de uma receita), a tarefa só é criada ao confirmar.
// `blocoPadrao` ({ nome, valor }) preenche o formulário de criar bloco.
/** Ops que tiram a tarefa de todos os blocos (e pomodoros), menos do bloco `fica`. */
export function opsTirarDosBlocos(blocos, tid, fica) {
  const ops = []
  for (const b of blocos) {
    if (b.id === fica) continue
    const tem = (b.tarefas || []).includes(tid)
    let mudou = false
    const pomos = {}
    for (const [k, v] of Object.entries(b.pomos || {})) {
      const ids = [v.tarefaId, ...(v.outras || [])].filter(Boolean)
      if (ids.includes(tid)) { mudou = true; const r = ids.filter((x) => x !== tid); pomos[k] = { ...v, tarefaId: r[0] || '', outras: r.slice(1) } } else pomos[k] = v
    }
    if (tem || mudou) ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: (b.tarefas || []).filter((x) => x !== tid), ...(mudou ? { pomos } : {}) } })
  }
  return ops
}

export function ColocarNoDia({ t, onFechar, semanaInicial, blocoPadrao, titulo = 'Colocar num dia', aoColocar }) {
  const { lista, mudar, lote, toast, um } = useStore()
  const [seg, setSeg] = useState(semanaInicial || segunda(t.data || hoje()))
  const [dia, setDia] = useState(t.data || '')
  const [novo, setNovo] = useState(null)
  const tarefas = lista('tarefa')
  const blocos = lista('bloco')
  const dias = Array.from({ length: 7 }, (_, i) => addD(seg, i))
  const doDia = (d) => tarefasDoDia(tarefas, d).filter((x) => x.id !== t.id)
  const blocosDia = dia ? blocos.filter((b) => b.data === dia).sort((a, b) => a.inicio - b.inicio) : []
  // Tarefa que já existe: tocar no dia já a muda para ele (sem horário); escolher um bloco é opcional.
  function escolherDia(d) {
    setDia(d); setNovo(null)
    if (!t.id || d === t.data) return
    lote([{ op: 'mudar', tipo: 'tarefa', id: t.id, dados: { data: d, hora: null, semana: null, entrada: false } }, ...opsTirarDosBlocos(blocos, t.id)])
    toast('Movida para ' + DSEM3[new Date(d + 'T12:00').getDay()].toLowerCase() + ' ' + curto(d) + '. Se quiser, escolha um bloco.')
    if (aoColocar) aoColocar(d)
  }
  function colocar(blocoId, blocoNovo) {
    const tid = t.id || novoId()
    const ops = [t.id ? { op: 'mudar', tipo: 'tarefa', id: tid, dados: { ...t, data: dia, hora: null, semana: null, entrada: false } }
      : { op: 'criar', tipo: 'tarefa', id: tid, dados: { ...t, data: dia, semana: null, entrada: false } }]
    if (blocoNovo) ops.push({ op: 'criar', tipo: 'bloco', id: novoId(), dados: { ...blocoNovo, data: dia, tarefas: [tid], feito: false } })
    for (const b of blocos) if (b.id === blocoId && !(b.tarefas || []).includes(tid)) ops.push({ op: 'mudar', tipo: 'bloco', id: b.id, dados: { tarefas: [...(b.tarefas || []), tid] } })
    if (t.id) ops.push(...opsTirarDosBlocos(blocos, tid, blocoId))
    lote(ops)
    toast((t.id ? 'Tarefa colocada em ' : 'Programado para ') + curto(dia) + (blocoNovo ? ' · bloco criado' : ''))
    if (aoColocar) aoColocar(dia)
    onFechar()
  }
  function abrirNovo() {
    const ultimo = blocosDia.length ? blocosDia[blocosDia.length - 1].fim : 9 * 60
    const inicio = Math.min(ultimo, 22 * 60)
    const duracao = Math.max((blocoPadrao && blocoPadrao.duracao) || 30, Math.ceil((+t.estimativa || 60) / 30) * 30)
    setNovo({ nome: (blocoPadrao && blocoPadrao.nome) || 'Novo bloco', valor: (blocoPadrao && blocoPadrao.valor) || 'neutro', inicio, fim: Math.min(inicio + duracao, 24 * 60 - 1) })
  }
  const lerHora = (v) => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + (m || 0) }
  function criarBloco(e) {
    e.preventDefault()
    if (novo.fim <= novo.inicio) { toast('O fim precisa ser depois do início'); return }
    const tipo = lerValorBloco(novo.valor, um, '')
    colocar(null, { nome: novo.nome.trim() || 'Novo bloco', area: tipo.area ?? null, projetoId: tipo.projetoId || '', inicio: novo.inicio, fim: novo.fim })
  }
  return (
    <Sheet titulo={titulo} onFechar={onFechar}>
      <p className="muted small" style={{ marginTop: -6 }}>{t.titulo}{t.estimativa ? ` · ${fmtMin(t.estimativa)}` : ''}</p>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <button className="btn sm" onClick={() => setSeg(addD(seg, -7))} aria-label="Semana anterior"><Ico n="left" /></button>
        <span className="small muted">semana de {curto(seg)}</span>
        <button className="btn sm" onClick={() => setSeg(addD(seg, 7))} aria-label="Próxima semana"><Ico n="right" /></button>
      </div>
      <div className="diasel">
        {dias.map((d) => { const ts = doDia(d); const min = somaEstimativa(ts); return (
          <button key={d} className="diaopt" aria-pressed={dia === d} onClick={() => escolherDia(d)}>
            <b>{DSEM3[new Date(d + 'T12:00').getDay()]} {new Date(d + 'T12:00').getDate()}</b>
            <span>{ts.length} tarefa{ts.length === 1 ? '' : 's'}{min ? ` · ${fmtMin(min)}` : ''}</span>
          </button>) })}
      </div>
      {dia && <>
        <h2>Em qual bloco?</h2>
        <div className="grid1">
          {blocosDia.map((b) => { const ocup = somaEstimativa((b.tarefas || []).map((id) => tarefas.find((x) => x.id === id)).filter(Boolean).filter((x) => x.id !== t.id)); const cap = b.fim - b.inicio; return (
            <button key={b.id} className={`bopt a-${b.area || 'neutro'}`} style={corBloco(b, um)} onClick={() => colocar(b.id)}>
              <span><b>{b.nome}</b> <span className="num">{hhmm(b.inicio)}–{hhmm(b.fim)}</span></span>
              <span className="small">{fmtMin(ocup) || '0 min'} de {fmtMin(cap)} ocupados</span>
            </button>) })}
          <button className="btn" onClick={() => colocar(null)}>Só no dia, sem horário</button>
          {!novo && <button className="btn" onClick={abrirNovo}><Ico n="plus" /> Criar bloco neste dia</button>}
          {novo && (
            <form className="card novo-bloco" onSubmit={criarBloco}>
              <span className="eyebrow">Novo bloco · {DSEM3[new Date(dia + 'T12:00').getDay()]} {curto(dia)}</span>
              <div className="field"><label htmlFor="nb-nome">Nome</label><input type="text" id="nb-nome" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} /></div>
              <div className="nb-horas">
                <div className="field"><label htmlFor="nb-ini">Início</label><input type="time" id="nb-ini" value={hhmm(novo.inicio)} onChange={(e) => { const i = lerHora(e.target.value); setNovo({ ...novo, inicio: i, fim: Math.min(i + (novo.fim - novo.inicio), 24 * 60 - 1) }) }} /></div>
                <div className="field"><label htmlFor="nb-fim">Fim</label><input type="time" id="nb-fim" value={hhmm(novo.fim)} onChange={(e) => setNovo({ ...novo, fim: lerHora(e.target.value) })} /></div>
              </div>
              <div className="field"><label htmlFor="nb-tipo">É de qual projeto?</label><OpcoesBloco id="nb-tipo" valor={novo.valor} onChange={(v) => setNovo({ ...novo, valor: v })} /></div>
              <div className="navrow"><button type="button" className="btn" onClick={() => setNovo(null)}>Cancelar</button><button type="submit" className="btn pri">Criar e colocar</button></div>
            </form>
          )}
        </div>
        {!blocosDia.length && !novo && <p className="small muted">Este dia ainda não tem blocos. Crie um aqui ou aplique um DRD em Semana › Blocos.</p>}
      </>}
    </Sheet>
  )
}

export function Mapa({ onFechar, ir }) {
  const { lista } = useStore()
  const entrada = lista('tarefa').filter((t) => t.entrada).length
  const vai = (r) => { ir(r); onFechar() }
  const { de } = useFotoPagina()
  const grupos = [
    ['Planejar', [['hoje', '/fotos/flores.jpg', 'Hoje'], ['semana', '/fotos/cafe.jpg', 'Semana'], ['projetos', '/fotos/notas.jpg', 'Projetos'], ['visao', '/fotos/casa.jpg', 'Visão e metas'],
      ['ciclo', '/fotos/planner.jpg', 'Ciclo'], ['padroes', '/fotos/vela.jpg', 'DRD'], ['habitos', '/fotos/vasos.jpg', 'Hábitos'], ['revisao', '/fotos/caneta.jpg', 'Revisão']]],
    ['Dia a dia', [['entrada', '/fotos/cha.jpg', 'Entrada' + (entrada ? ' · ' + entrada : '')], ['refeicoes', '/fotos/salada.jpg', 'Refeições'], ['compras', '/fotos/mesa.jpg', 'Compras'],
      ['listas', '/fotos/livros.jpg', 'Listas'], ['casa', '/fotos/sala.jpg', 'Casa'], ['pausas', '/fotos/lavanda.jpg', '10 min'], ['insights', '/fotos/escrita.jpg', 'Insights']]],
  ]
  return (
    <Sheet titulo="Menu" onFechar={onFechar}>
      {grupos.map(([nome, itens]) => (
        <div key={nome}>
          <span className="eyebrow" style={{ display: 'block', margin: '4px 0 8px' }}>{nome}</span>
          <div className="tiles menu-tiles">
            {itens.map(([r, f, l]) => <button key={r} className="tile" onClick={() => vai(r)}><Img src={de(r) || f} /><span>{l}</span></button>)}
          </div>
        </div>
      ))}
      <button className="btn sm" style={{ marginTop: 14 }} onClick={() => vai('ajustes')}><Ico n="ajustes" s={15} /> Ajustes e backup</button>
    </Sheet>
  )
}

/** Atalho na linha da tarefa: abre a primeira foto em tela cheia. */
export function FotoRapida({ src, n }) {
  const [ver, setVer] = useState(false)
  return <>
    <button type="button" className="foto-rapida" onClick={(e) => { e.stopPropagation(); setVer(true) }} aria-label="Ver a foto da tarefa"><Img src={src} />{n > 1 && <b>{n}</b>}</button>
    {ver && <VerFoto src={src} onFechar={() => setVer(false)} />}
  </>
}

/** Escolher a repetição: Nenhuma, Diariamente, Semanal, Mensal, Anualmente, Dias úteis ou Personalizado. */
export function EscolherRepeticao({ valor, base, onChange, onFechar }) {
  const [pers, setPers] = useState(valor && valor.tipo === 'personalizado')
  const [n, setN] = useState((valor && valor.intervalo) || 1)
  const [uni, setUni] = useState((valor && valor.unidade) || 'semana')
  const [dias, setDias] = useState((valor && valor.dias && valor.dias.length) ? valor.dias : [new Date(base + 'T12:00').getDay()])
  const dia = new Date(base + 'T12:00')
  const opcoes = [
    [null, 'Nenhuma', ''],
    [{ tipo: 'diaria' }, 'Diariamente', ''],
    [{ tipo: 'semanal', dias: [dia.getDay()] }, 'Semanal', nomeDiaSemana(base)],
    [{ tipo: 'mensal' }, 'Mensal', 'dia ' + dia.getDate()],
    [{ tipo: 'anual' }, 'Anualmente', curto(base)],
    [{ tipo: 'uteis' }, 'Todos os dias úteis', 'seg a sex'],
  ]
  const igual = (a, b) => (!a && !b) || (a && b && a.tipo === b.tipo)
  const escolher = (r) => { onChange(r); onFechar() }
  const personalizada = { tipo: 'personalizado', intervalo: n, unidade: uni, dias: uni === 'semana' ? [...dias].sort() : [] }
  return (
    <Sheet titulo={pers ? 'Repetição personalizada' : 'Repetir'} onFechar={onFechar}>
      {!pers ? (
        <div className="rep-lista">
          {opcoes.map(([r, l, extra]) => (
            <button key={l} type="button" className="rep-op" aria-pressed={igual(valor, r) && (!valor || valor.tipo !== 'personalizado')} onClick={() => escolher(r)}>
              <span>{l} {extra && <span className="small muted">({extra})</span>}</span>{igual(valor, r) && <Ico n="check" s={14} />}
            </button>))}
          <button type="button" className="rep-op" aria-pressed={!!valor && valor.tipo === 'personalizado'} onClick={() => setPers(true)}><span>Personalizado {valor && valor.tipo === 'personalizado' && <span className="small muted">({textoRepeticao(valor, base)})</span>}</span><Ico n="right" s={14} /></button>
        </div>
      ) : (
        <>
          <div className="field"><label>Frequência</label>
            <div className="rep-freq"><span>A cada</span>
              <button type="button" className="iconbtn" onClick={() => setN(Math.max(1, n - 1))} aria-label="Menos">−</button><b className="num">{n}</b><button type="button" className="iconbtn" onClick={() => setN(Math.min(30, n + 1))} aria-label="Mais">+</button>
              <div className="chips">{[['dia', n > 1 ? 'dias' : 'dia'], ['semana', n > 1 ? 'semanas' : 'semana'], ['mes', n > 1 ? 'meses' : 'mês'], ['ano', n > 1 ? 'anos' : 'ano']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={uni === k} onClick={() => setUni(k)}>{l}</button>)}</div>
            </div></div>
          {uni === 'semana' && <div className="field"><label>Em quais dias</label>
            <div className="chips">{DSEM3.map((d, i) => <button key={i} type="button" className="chip" aria-pressed={dias.includes(i)} onClick={() => setDias(dias.includes(i) ? (dias.length > 1 ? dias.filter((x) => x !== i) : dias) : [...dias, i])}>{d.toLowerCase()}</button>)}</div></div>}
          <p className="small muted">{textoRepeticao(personalizada, base)}</p>
          <div className="navrow"><button type="button" className="btn" onClick={() => setPers(false)}>Voltar</button><button type="button" className="btn pri" onClick={() => escolher(personalizada)}>Pronto</button></div>
        </>
      )}
    </Sheet>
  )
}
