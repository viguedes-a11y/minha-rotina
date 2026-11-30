// Refeições: receitas (com preparo programado num dia/bloco) e lista de compras (com o local de cada compra).
import { useState } from 'react'
import { useStore } from '../store'
import { DSEM3, addD, curto, fmtMin, hhmm, hoje, novoId, segunda } from '../util'
import { ColocarNoDia, Confirmar, FotoBotao, Head, Ico, Img, Seg, Sheet } from '../ui'
import RECEITAS_MARMITAS from '../receitasMarmitas.json'
import Casa from './Casa'

const CATEGORIAS = ['Proteína', 'Carboidrato', 'Legumes', 'Jantar', 'Café da manhã', 'Lanche', 'Outro']
const UNIDADES = ['g', 'kg', 'ml', 'l', 'un', 'dente', 'maço', 'colher (sopa)', 'colher (chá)', 'xícara', 'lata', 'caixa', 'pacote', 'a gosto']
const LOCAIS_INICIAIS = ['Mercado', 'Feira', 'Açougue']
const PLURAL = { dente: 'dentes', 'maço': 'maços', 'colher (sopa)': 'colheres (sopa)', 'colher (chá)': 'colheres (chá)', 'xícara': 'xícaras', lata: 'latas', caixa: 'caixas', pacote: 'pacotes' }
const fmtQtd = (q, un) => { if (un === 'a gosto') return 'a gosto'; const n = Number(q || 0); const u = n > 1 && PLURAL[un] ? PLURAL[un] : un || ''; return `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${u}`.trim() }

/** Refeições: receitas (marmitas) e lista de compras. */
export default function Refeicoes({ onMapa, aba: abaInicial = 'cardapio' }) {
  const [aba, setAba] = useState(abaInicial)
  return (
    <>
      <Head eyebrow="Dia a dia" titulo="Refeições" q="Cardápio da semana, receitas e compras" onMapa={onMapa} />
      <div className="toolbar" style={{ marginTop: -6 }}><Seg itens={[['cardapio', 'Cardápio'], ['receitas', 'Receitas'], ['compras', 'Compras']]} valor={aba} onChange={setAba} /></div>
      {aba === 'cardapio' ? <Cardapio irCompras={() => setAba('compras')} /> : aba === 'receitas' ? <Receitas irCompras={() => setAba('compras')} /> : <Compras />}
    </>
  )
}

/** Melhorias casa: cuidados, pequenas reformas e organização por cômodo. */
export function MelhoriasCasa({ onMapa }) {
  return (
    <>
      <Head eyebrow="Dia a dia" titulo="Melhorias casa" q="Cuidados, pequenas reformas e organização" onMapa={onMapa} />
      <Casa />
    </>
  )
}

/* ---------------- receitas ---------------- */
// Preparos programados: tarefas ligadas a uma receita (receitaId), de hoje em diante e ainda não feitas.
function useProgramadas() {
  const { lista } = useStore()
  const blocos = lista('bloco')
  return lista('tarefa').filter((t) => t.receitaId && !t.feita && t.data && t.data >= hoje())
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((t) => ({ t, bloco: blocos.find((b) => (b.tarefas || []).includes(t.id)) }))
}
const diaCurto = (d) => DSEM3[new Date(d + 'T12:00').getDay()] + ' ' + curto(d)
const quandoTxt = ({ t, bloco }) => diaCurto(t.data) + (bloco ? ` · ${bloco.nome} ${hhmm(bloco.inicio)}` : '')

function Receitas({ irCompras }) {
  const { lista, lote, toast, um } = useStore()
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState('Todas')
  const [ver, setVer] = useState(null)
  const [editar, setEditar] = useState(null)
  const todas = lista('receita').sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'))
  const q = busca.trim().toLowerCase()
  const filtradas = todas.filter((r) => (cat === 'Todas' || r.categoria === cat) && (!q || (r.nome || '').toLowerCase().includes(q) || (r.ingredientes || []).some((i) => (i.nome || '').toLowerCase().includes(q))))
  const cats = ['Todas', ...CATEGORIAS.filter((c) => todas.some((r) => r.categoria === c))]
  const programadas = useProgramadas()

  function importar() {
    const existentes = new Set(todas.map((r) => (r.nome || '').toLowerCase()))
    const ops = RECEITAS_MARMITAS.filter((r) => !existentes.has(r.nome.toLowerCase())).map((r) => ({ op: 'criar', tipo: 'receita', id: novoId(), dados: { ...r, foto: '', notas: '' } }))
    if (!ops.length) { toast('Essas receitas já estão aqui'); return }
    lote(ops)
    toast(ops.length + ' receitas trazidas do Marmitas da Semana')
  }

  return (
    <>
      <div className="row-actions" style={{ marginBottom: 10 }}>
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar receita ou ingrediente" aria-label="Buscar receita" style={{ flex: '1 1 200px' }} />
        <button className="btn pri" onClick={() => setEditar({})}><Ico n="plus" /> Receita</button>
      </div>
      {programadas.length > 0 && <>
        <h2 style={{ marginTop: 4 }}>Programadas <span className="aux">{programadas.length}</span></h2>
        <div className="programadas">{programadas.map((x) => (
          <button key={x.t.id} className="prog" onClick={() => setVer(x.t.receitaId)}>
            <span className="dt">{diaCurto(x.t.data)}</span>
            <span style={{ flex: 1, minWidth: 0 }}><b>{(um('receita', x.t.receitaId) || {}).nome || x.t.titulo}</b>{x.bloco && <span className="small muted"> · {x.bloco.nome} {hhmm(x.bloco.inicio)}</span>}</span>
          </button>))}</div>
      </>}
      {todas.length > 0 && <div className="chips" style={{ marginBottom: 12 }}>{cats.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>}
      {!todas.length ? (
        <div className="vazio">
          Nenhuma receita ainda.
          <button className="btn sm pri" onClick={importar}>Trazer as {RECEITAS_MARMITAS.length} receitas do Marmitas da Semana</button>
          <button className="btn sm" onClick={() => setEditar({})}><Ico n="plus" /> Escrever uma receita</button>
        </div>
      ) : (
        <div className="rec-lista">
          {filtradas.map((r) => (
            <button key={r.id} className="gcard receita" onClick={() => setVer(r.id)}>
              <div className="gimg">{r.foto ? <Img src={r.foto} /> : <div className="rec-ph"><span>{(r.nome || '?').slice(0, 1)}</span></div>}</div>
              <div className="gbody"><span className="tag a-trab" style={{ alignSelf: 'flex-start' }}>{r.categoria || 'Outro'}</span><span className="nm">{r.nome}</span>
                <span className="ln">{[r.categoria || 'Outro', r.rendimento, r.tempo ? fmtMin(r.tempo) : ''].filter(Boolean).join(' · ')}</span></div>
            </button>
          ))}
          {!filtradas.length && <p className="small muted">Nada encontrado.</p>}
        </div>
      )}
      {todas.length > 0 && todas.length < RECEITAS_MARMITAS.length && <p className="small muted" style={{ marginTop: 14 }}><button className="tlink" style={{ textDecoration: 'underline' }} onClick={importar}>Trazer as receitas do Marmitas da Semana</button> (as que ainda não estão aqui).</p>}
      {ver && <VerReceita id={ver} onFechar={() => setVer(null)} onEditar={(r) => { setVer(null); setEditar(r) }} irCompras={irCompras} />}
      {editar && <EditarReceita r={editar} onFechar={() => setEditar(null)} />}
    </>
  )
}

function VerReceita({ id, onFechar, onEditar, irCompras }) {
  const { um, lista, lote, remover, toast } = useStore()
  const r = um('receita', id)
  const [marcados, setMarcados] = useState(() => new Set((r ? r.ingredientes || [] : []).map((_, i) => i)))
  const [local, setLocal] = useState('')
  const [conf, setConf] = useState(false)
  const [programar, setProgramar] = useState(null)
  const locais = useLocais()
  const minhas = useProgramadas().filter((x) => x.t.receitaId === id)
  if (!r) return null
  if (programar) return (
    <ColocarNoDia t={programar} titulo={programar.id ? 'Mudar o dia do preparo' : 'Quando vou fazer?'} blocoPadrao={{ nome: 'Cozinhar', valor: 'rotina', duracao: 60 }} onFechar={() => setProgramar(null)} />
  )
  const novoPreparo = () => ({ titulo: 'Preparar ' + r.nome, receitaId: r.id, projetoId: '', area: 'vida', estimativa: +r.tempo || 0, feita: false, prioridade: false,
    descricao: 'Receita em Refeições' + (r.rendimento ? ' · rende ' + r.rendimento : ''), subtarefas: (r.preparo || []).map((p) => ({ t: p, f: false })), criadoEm: new Date().toISOString() })
  const ings = r.ingredientes || []
  function paraLista() {
    const ops = ings.filter((_, i) => marcados.has(i)).map((i) => ({ op: 'criar', tipo: 'compra', id: novoId(), dados: { nome: i.nome, qtd: fmtQtd(i.qtd, i.un), local: local || '', comprado: false, receita: r.nome, criadoEm: new Date().toISOString() } }))
    if (!ops.length) { toast('Marque os ingredientes que quer comprar'); return }
    lote(ops)
    toast(ops.length + ' itens na lista de compras')
    onFechar(); irCompras()
  }
  if (conf) return <Confirmar texto={`Excluir a receita “${r.nome}”?`} onSim={() => { remover('receita', id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo={r.nome} onFechar={onFechar} largo>
      {r.foto && <div className="cover"><Img src={r.foto} /></div>}
      <div className="row-actions"><span className="tag a-trab">{r.categoria || 'Outro'}</span><span className="small muted">{[r.rendimento, r.tempo ? fmtMin(r.tempo) + ' de preparo' : ''].filter(Boolean).join(' · ')}</span></div>
      <div className="row-actions" style={{ marginTop: 10 }}>
        <button className="btn pri" onClick={() => setProgramar(novoPreparo())}><Ico n="cal" /> Programar preparo</button>
        {minhas.map((x) => <button key={x.t.id} className="chip" onClick={() => setProgramar(x.t)} title="Mudar o dia ou o bloco">{quandoTxt(x)}</button>)}
      </div>
      <h2>Ingredientes <span className="aux">marque o que precisa comprar</span></h2>
      <ul className="subtasks">{ings.map((i, k) => (
        <li key={k}><input type="checkbox" checked={marcados.has(k)} onChange={() => setMarcados((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })} aria-label={'Comprar ' + i.nome} />
          <span style={{ flex: 1 }}>{i.nome}</span><span className="small muted num">{fmtQtd(i.qtd, i.un)}</span></li>
      ))}</ul>
      <div className="field" style={{ marginTop: 10 }}><label>Comprar onde?</label>
        <div className="chips">{locais.map((l) => <button key={l} type="button" className="chip" aria-pressed={local === l} onClick={() => setLocal(local === l ? '' : l)}>{l}</button>)}</div></div>
      <button className="btn pri" onClick={paraLista}><Ico n="plus" /> Pôr na lista de compras</button>
      {(r.preparo || []).length > 0 && <>
        <h2>Modo de preparo</h2>
        <ol className="preparo">{r.preparo.map((p, k) => <li key={k}>{p}</li>)}</ol>
      </>}
      {r.notas && <><h2>Notas</h2><p className="muted" style={{ whiteSpace: 'pre-line' }}>{r.notas}</p></>}
      <div className="navrow"><button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir</button><button className="btn" onClick={() => onEditar(r)}><Ico n="pen" /> Editar</button></div>
    </Sheet>
  )
}

function EditarReceita({ r, onFechar }) {
  const { criar, mudar } = useStore()
  const [f, setF] = useState(() => ({ nome: r.nome || '', categoria: r.categoria || 'Proteína', rendimento: r.rendimento || '', tempo: r.tempo || '', foto: r.foto || '', notas: r.notas || '',
    ingredientes: (r.ingredientes || []).map((i) => ({ ...i })), preparo: (r.preparo || []).join('\n') }))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const setIng = (k, campo, v) => set('ingredientes', f.ingredientes.map((i, j) => (j === k ? { ...i, [campo]: v } : i)))
  function salvar() {
    if (!f.nome.trim()) return
    const dados = { ...f, nome: f.nome.trim(), tempo: +f.tempo || 0, ingredientes: f.ingredientes.filter((i) => (i.nome || '').trim()).map((i) => ({ ...i, nome: i.nome.trim(), qtd: +i.qtd || 0 })),
      preparo: f.preparo.split('\n').map((x) => x.trim()).filter(Boolean) }
    if (r.id) mudar('receita', r.id, dados); else criar('receita', dados)
    onFechar()
  }
  return (
    <Sheet titulo={r.id ? 'Editar receita' : 'Nova receita'} onFechar={onFechar} largo>
      <div className="field"><label htmlFor="rc-n">Nome</label><input type="text" id="rc-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus={!r.id} /></div>
      <div className="field"><label>Categoria</label><div className="chips">{CATEGORIAS.map((c) => <button key={c} type="button" className="chip" aria-pressed={f.categoria === c} onClick={() => set('categoria', c)}>{c}</button>)}</div></div>
      <div className="field"><label>Rende e tempo</label><div className="inline">
        <input type="text" value={f.rendimento} onChange={(e) => set('rendimento', e.target.value)} placeholder="Ex.: 6 porções" aria-label="Rendimento" style={{ flex: '1 1 140px' }} />
        <input type="number" min="0" value={f.tempo} onChange={(e) => set('tempo', e.target.value)} placeholder="min" aria-label="Tempo em minutos" style={{ width: 100 }} /> <span className="small muted">min</span>
      </div></div>
      <div className="field"><label>Ingredientes</label>
        <div className="ings">{f.ingredientes.map((i, k) => (
          <div key={k} className="ing-row">
            <input type="number" min="0" step="any" value={i.qtd} onChange={(e) => setIng(k, 'qtd', e.target.value)} aria-label="Quantidade" />
            <select value={i.un} onChange={(e) => setIng(k, 'un', e.target.value)} aria-label="Unidade">{UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}</select>
            <input type="text" value={i.nome} onChange={(e) => setIng(k, 'nome', e.target.value)} placeholder="ingrediente" aria-label="Ingrediente" />
            <button type="button" className="iconbtn" onClick={() => set('ingredientes', f.ingredientes.filter((_, j) => j !== k))} aria-label="Remover ingrediente"><Ico n="trash" s={15} /></button>
          </div>))}</div>
        <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => set('ingredientes', [...f.ingredientes, { qtd: '', un: 'g', nome: '' }])}><Ico n="plus" /> Ingrediente</button>
      </div>
      <div className="field"><label htmlFor="rc-p">Modo de preparo <span className="small muted" style={{ fontWeight: 400 }}>· um passo por linha</span></label><textarea id="rc-p" rows={6} value={f.preparo} onChange={(e) => set('preparo', e.target.value)} /></div>
      <div className="field"><label htmlFor="rc-o">Notas</label><textarea id="rc-o" value={f.notas} onChange={(e) => set('notas', e.target.value)} placeholder="Dicas, variações, onde guardar…" /></div>
      <div className="field"><label>Foto</label><div className="inline">{f.foto && <Img src={f.foto} style={{ width: 80, height: 60, borderRadius: 10, objectFit: 'cover' }} />}<FotoBotao onFoto={(u) => set('foto', u)} rotulo={f.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="navrow"><span /><button className="btn pri" onClick={salvar}>{r.id ? 'Salvar' : 'Criar'}</button></div>
    </Sheet>
  )
}

/* ---------------- lista de compras ---------------- */
function useLocais() {
  const { um } = useStore()
  const cfg = um('config', 'locais-compra')
  return cfg && Array.isArray(cfg.lista) ? cfg.lista : LOCAIS_INICIAIS
}

function Compras() {
  const { lista, um, criar, mudar, remover, lote, toast } = useStore()
  const locais = useLocais()
  const [nome, setNome] = useState('')
  const [qtd, setQtd] = useState('')
  const [local, setLocal] = useState(locais[0] || '')
  const [gerenciar, setGerenciar] = useState(false)
  const [novoLocal, setNovoLocal] = useState('')
  const [conf, setConf] = useState(false)
  const itens = lista('compra').sort((a, b) => ((a.criadoEm || '') < (b.criadoEm || '') ? -1 : 1))
  const pendentes = itens.filter((i) => !i.comprado)
  const comprados = itens.filter((i) => i.comprado)
  const grupos = [...locais, ...[...new Set(pendentes.map((i) => i.local || ''))].filter((l) => !locais.includes(l))]
  const salvarLocais = (l) => (um('config', 'locais-compra') ? mudar('config', 'locais-compra', { lista: l }) : criar('config', { id: 'locais-compra', lista: l }))

  function adicionar(e) {
    e.preventDefault()
    const n = nome.trim()
    if (!n) return
    criar('compra', { nome: n, qtd: qtd.trim(), local, comprado: false, criadoEm: new Date().toISOString() })
    setNome(''); setQtd('')
  }
  async function copiar() {
    const txt = grupos.map((g) => { const its = pendentes.filter((i) => (i.local || '') === g); return its.length ? `${g || 'Sem local'}\n` + its.map((i) => `☐ ${i.nome}${i.qtd ? ' — ' + i.qtd : ''}`).join('\n') : '' }).filter(Boolean).join('\n\n')
    try { await navigator.clipboard.writeText(txt); toast('Lista copiada') } catch { toast('Não consegui copiar neste aparelho') }
  }

  return (
    <>
      <form className="captura compras-add" onSubmit={adicionar}>
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="O que comprar" aria-label="Item" />
        <input type="text" value={qtd} onChange={(e) => setQtd(e.target.value)} placeholder="Qtd." aria-label="Quantidade" className="qtd" />
        <button className="btn pri" type="submit"><Ico n="plus" /></button>
      </form>
      <div className="chips" style={{ marginTop: 8 }}>
        <span className="small muted">Comprar em:</span>
        {locais.map((l) => <button key={l} type="button" className="chip" aria-pressed={local === l} onClick={() => setLocal(l)}>{l}</button>)}
        <button type="button" className="chip" aria-pressed={local === ''} onClick={() => setLocal('')}>Sem local</button>
      </div>

      {grupos.map((g) => {
        const its = pendentes.filter((i) => (i.local || '') === g)
        if (!its.length) return null
        return (
          <div key={g || 'sem'}>
            <h2>{g || 'Sem local'} <span className="aux">{its.length}</span></h2>
            <ul className="log">{its.map((i) => (
              <li key={i.id}>
                <button className="rchk" onClick={() => mudar('compra', i.id, { comprado: true })} aria-label={'Comprado: ' + i.nome} />
                <span className="n compra-n"><span>{i.nome}{i.qtd && <span className="small muted"> · {i.qtd}</span>}</span>{i.receita && <span className="sub">{i.receita}</span>}</span>
                <select value={i.local || ''} onChange={(e) => mudar('compra', i.id, { local: e.target.value })} aria-label="Mudar o local" className="sel-local">
                  {locais.map((l) => <option key={l} value={l}>{l}</option>)}<option value="">Sem local</option>
                </select>
                <button className="iconbtn" onClick={() => remover('compra', i.id)} aria-label={'Tirar ' + i.nome}><Ico n="trash" s={14} /></button>
              </li>))}</ul>
          </div>
        )
      })}
      {!pendentes.length && <div className="vazio" style={{ marginTop: 16 }}>Lista vazia. Anote acima o que falta, ou abra uma receita e toque em “Pôr na lista de compras”.</div>}

      <div className="row-actions" style={{ marginTop: 16 }}>
        {pendentes.length > 0 && <button className="btn sm" onClick={copiar}>Copiar lista</button>}
        {comprados.length > 0 && <button className="btn sm" onClick={() => setConf(true)}>Limpar comprados ({comprados.length})</button>}
        <button className="btn sm" onClick={() => setGerenciar(!gerenciar)}>{gerenciar ? 'Pronto' : 'Editar locais'}</button>
      </div>
      {gerenciar && (
        <div className="card" style={{ marginTop: 10 }}>
          <span className="eyebrow">Onde você compra</span>
          <ul className="plain" style={{ marginTop: 8 }}>{locais.map((l) => <li key={l}><span style={{ flex: 1 }}>{l}</span><button className="iconbtn" onClick={() => salvarLocais(locais.filter((x) => x !== l))} aria-label={'Remover ' + l}><Ico n="trash" s={14} /></button></li>)}</ul>
          <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); const v = novoLocal.trim(); if (v && !locais.includes(v)) salvarLocais([...locais, v]); setNovoLocal('') }}>
            <input type="text" value={novoLocal} onChange={(e) => setNovoLocal(e.target.value)} placeholder="Ex.: Mercadona, Hortifruti do bairro" aria-label="Novo local" /><button className="btn sm" type="submit">Adicionar</button>
          </form>
        </div>
      )}
      {comprados.length > 0 && <>
        <h2>Comprados <span className="aux">{comprados.length}</span></h2>
        <ul className="log">{comprados.map((i) => (
          <li key={i.id}><button className="rchk v2" onClick={() => mudar('compra', i.id, { comprado: false })} aria-label={'Desmarcar ' + i.nome}><Ico n="check" s={11} /></button>
            <span className="n" style={{ textDecoration: 'line-through', color: 'var(--ink-3)' }}>{i.nome}</span><span className="small muted">{i.local}</span></li>))}</ul>
      </>}
      {conf && <Confirmar texto={`Tirar da lista os ${comprados.length} itens já comprados?`} sim="Limpar" onSim={() => { lote(comprados.map((i) => ({ op: 'remover', tipo: 'compra', id: i.id }))); setConf(false) }} onNao={() => setConf(false)} />}
    </>
  )
}

/* ---------------- cardápio da semana ---------------- */
const REFEICOES = [['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['lanche', 'Lanche'], ['jantar', 'Jantar']]
const CAT_REF = { cafe: ['Café da manhã'], lanche: ['Lanche'], almoco: ['Proteína', 'Carboidrato', 'Legumes', 'Outro'], jantar: ['Jantar', 'Proteína', 'Legumes', 'Outro'] }

function Cardapio({ irCompras }) {
  const { um, lista, criar, mudar, lote, toast } = useStore()
  const [seg, setSeg] = useState(segunda(hoje()))
  const [escolher, setEscolher] = useState(null)
  const reg = um('cardapio', seg)
  const dias = Array.from({ length: 7 }, (_, i) => addD(seg, i))
  const pratos = (d, k) => (((reg && reg.dias) || {})[d] || {})[k] || []
  const nomePrato = (x) => (x.receitaId ? ((um('receita', x.receitaId) || {}).nome || 'receita apagada') : x.texto)
  function salvar(diasSel, k, novos) {
    const ds = { ...((reg && reg.dias) || {}) }
    for (const d of diasSel) { ds[d] = { ...(ds[d] || {}), [k]: novos }; if (!novos.length) delete ds[d][k] }
    reg ? mudar('cardapio', seg, { dias: ds }) : criar('cardapio', { id: seg, dias: ds })
  }
  function paraCompras() {
    // Cada receita conta uma vez na semana (uma receita de marmita já rende para vários dias).
    const soma = {}
    const usadas = new Set()
    for (const d of dias) for (const [k] of REFEICOES) for (const x of pratos(d, k)) if (x.receitaId) usadas.add(x.receitaId)
    for (const rid of usadas) {
      const r = um('receita', rid)
      if (!r) continue
      for (const i of r.ingredientes || []) { const c = (i.nome || '').toLowerCase() + '|' + (i.un || ''); soma[c] = soma[c] || { nome: i.nome, un: i.un, qtd: 0 }; soma[c].qtd += +i.qtd || 0 }
    }
    const ja = new Set(lista('compra').filter((c) => !c.comprado).map((c) => (c.nome || '').toLowerCase()))
    const ops = Object.values(soma).filter((i) => !ja.has((i.nome || '').toLowerCase())).map((i) => ({ op: 'criar', tipo: 'compra', id: novoId(), dados: { nome: i.nome, qtd: fmtQtd(i.qtd, i.un), local: '', comprado: false, receita: 'Cardápio de ' + curto(seg), criadoEm: new Date().toISOString() } }))
    if (!ops.length) { toast(Object.keys(soma).length ? 'Esses ingredientes já estão na lista' : 'Escolha receitas no cardápio primeiro'); return }
    lote(ops); toast(ops.length + ' ingredientes na lista de compras'); irCompras()
  }
  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <button className="btn sm" onClick={() => setSeg(addD(seg, -7))} aria-label="Semana anterior"><Ico n="left" /></button>
        <span className="small muted">{curto(seg)} a {curto(addD(seg, 6))}{seg === segunda(hoje()) ? ' · esta semana' : ''}</span>
        <button className="btn sm" onClick={() => setSeg(addD(seg, 7))} aria-label="Próxima semana"><Ico n="right" /></button>
      </div>
      <div className="cardapio">
        {dias.map((d) => (
          <div key={d} className={'card cd-dia' + (d === hoje() ? ' hoje' : '')}>
            <div className="cd-cab"><b>{DSEM3[new Date(d + 'T12:00').getDay()]}</b> <span className="num small muted">{curto(d)}</span>{d === hoje() && <span className="cd-hoje">hoje</span>}</div>
            {REFEICOES.map(([k, l]) => { const ps = pratos(d, k); return (
              <button key={k} className="cd-ref" onClick={() => setEscolher({ d, k })}>
                <span className="cd-l">{l}</span>
                <span className={'cd-v' + (ps.length ? '' : ' cd-nada')}>{ps.length ? ps.map(nomePrato).join(' + ') : '—'}</span>
              </button>) })}
          </div>
        ))}
      </div>
      <div className="row-actions" style={{ marginTop: 14 }}>
        <button className="btn sm pri" onClick={paraCompras}><Ico n="compras" /> Ingredientes da semana para a lista</button>
      </div>
      <p className="small muted" style={{ marginTop: 10 }}>Toque numa refeição para escolher uma receita ou escrever. Dá para repetir o mesmo prato em vários dias, bom para as marmitas.</p>
      {escolher && <EscolherPrato dias={dias} d={escolher.d} k={escolher.k} atuais={pratos(escolher.d, escolher.k)} nomePrato={nomePrato}
        onSalvar={(sel, novos) => { salvar(sel, escolher.k, novos); setEscolher(null) }} onFechar={() => setEscolher(null)} />}
    </>
  )
}

function EscolherPrato({ dias, d, k, atuais, nomePrato, onSalvar, onFechar }) {
  const { lista } = useStore()
  const [sel, setSel] = useState([d])
  const [itens, setItens] = useState(atuais)
  const [busca, setBusca] = useState('')
  const [texto, setTexto] = useState('')
  const q = busca.trim().toLowerCase()
  const receitas = lista('receita').filter((r) => !q || (r.nome || '').toLowerCase().includes(q))
    .sort((a, b) => Number(!(CAT_REF[k] || []).includes(a.categoria)) - Number(!(CAT_REF[k] || []).includes(b.categoria)) || (a.nome || '').localeCompare(b.nome || '', 'pt-BR'))
  const tem = (r) => itens.some((x) => x.receitaId === r.id)
  const alterna = (r) => setItens(tem(r) ? itens.filter((x) => x.receitaId !== r.id) : [...itens, { receitaId: r.id }])
  const nomeK = (REFEICOES.find(([x]) => x === k) || [])[1]
  return (
    <Sheet titulo={nomeK} onFechar={onFechar} alto>
      <div className="field"><label>Em quais dias?</label>
        <div className="chips">{dias.map((x) => <button key={x} type="button" className="chip" aria-pressed={sel.includes(x)} onClick={() => setSel(sel.includes(x) ? sel.filter((y) => y !== x) : [...sel, x])}>{DSEM3[new Date(x + 'T12:00').getDay()]}</button>)}</div></div>
      {itens.length > 0 && <div className="chips" style={{ marginBottom: 10 }}>{itens.map((x, i) => <span key={i} className="chip on-x">{nomePrato(x)}<button type="button" onClick={() => setItens(itens.filter((_, j) => j !== i))} aria-label="Tirar">×</button></span>)}</div>}
      <form style={{ display: 'flex', gap: 8, marginBottom: 10 }} onSubmit={(e) => { e.preventDefault(); const t = texto.trim(); if (t) { setItens([...itens, { texto: t }]); setTexto('') } }}>
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escrever (ex.: ovos mexidos, comer fora)" aria-label="Escrever o prato" />
        <button className="btn sm" type="submit">Pôr</button>
      </form>
      <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar receita" aria-label="Buscar receita" style={{ marginBottom: 8 }} />
      <div className="cd-receitas">{receitas.map((r) => (
        <button key={r.id} type="button" className="pm-opt" aria-pressed={tem(r)} onClick={() => alterna(r)}><span>{r.nome}</span><span className="small muted">{r.categoria || ''}</span></button>))}
        {!receitas.length && <span className="small muted">Nenhuma receita{q ? ' com esse nome' : ''}.</span>}
      </div>
      <div className="navrow"><button className="btn" onClick={() => onSalvar(sel, [])}>Deixar vazio</button><button className="btn pri" onClick={() => onSalvar(sel.length ? sel : [d], itens)}>Salvar</button></div>
    </Sheet>
  )
}
