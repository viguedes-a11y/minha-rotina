import { useRef, useState } from 'react'
import { FormRecado, useRecados } from '../recados'
import { ListaRecados } from './Recados'
import { useStore } from '../store'
import { AREAS, addD, curto, diffD, hoje, segunda } from '../util'
import { Confirmar, Estimativa, Head, Ico, OpcoesProjeto, Seg, Sheet, SeletorQuando } from '../ui'

const quandoFoi = (iso) => {
  if (!iso) return ''
  const d = iso.slice(0, 10), n = diffD(d, hoje())
  return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : n < 7 ? `há ${n} dias` : curto(d)
}

export default function Entrada({ onMapa }) {
  const { lista, criar, remover, toast } = useStore()
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState('recado')
  const R = useRecados()
  const [org, setOrg] = useState(null)
  const [desc, setDesc] = useState(null)
  const ref = useRef(null)
  const itens = lista('tarefa').filter((t) => t.entrada).sort((a, b) => ((a.criadoEm || '') < (b.criadoEm || '') ? 1 : -1))

  function guardar(e) {
    e.preventDefault()
    const t = texto.trim()
    if (!t) return
    criar('tarefa', { titulo: t, entrada: true, data: null, feita: false, criadoEm: new Date().toISOString() })
    setTexto('')
    ref.current && ref.current.focus()
  }

  return (
    <>
      <Head eyebrow="Anote aqui, organize depois" titulo="Entrada" q="Recados e tudo o que ainda não tem lugar" onMapa={onMapa} foto="entrada" />
      <div className="toolbar" style={{ marginTop: -6 }}><Seg itens={[['recado', 'Recado'], ['organizar', 'Para organizar']]} valor={tipo} onChange={setTipo} /></div>
      {tipo === 'recado'
        ? <div className="card" style={{ marginBottom: 6 }}><FormRecado autoFocus={false} /></div>
        : <form className="captura" onSubmit={guardar}>
          <input ref={ref} type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Uma ideia, uma tarefa, qualquer coisa…" aria-label="Nova anotação" />
          <button className="btn pri" type="submit"><Ico n="plus" /> Guardar</button>
        </form>}
      <p className="small muted" style={{ margin: '6px 2px 0' }}>{tipo === 'recado' ? 'Recado: algo rápido que você resolve (ligar, agendar, pagar, comprar). Com dia, aparece em Hoje.' : 'Para organizar: anote sem pensar; depois vira tarefa de um projeto, vai para um dia ou é descartado.'}</p>

      <h2>Recados <span className="aux">{R.abertos.length}</span></h2>
      <ListaRecados />

      <h2>Para organizar <span className="aux">{itens.length}</span></h2>
      {itens.length ? (
        <div className="grid1">
          {itens.map((t) => (
            <div key={t.id} className="card entrada-item">
              <div className="t">
                <span className="nome">{t.titulo}</span>
                {t.descricao && <span className="tdesc">{t.descricao}</span>}
                <span className="sub">anotado {quandoFoi(t.criadoEm)}</span>
              </div>
              <div className="row-actions">
                <button className="btn sm pri" onClick={() => setOrg(t)}>Organizar</button>
                <button className="iconbtn" onClick={() => setDesc(t)} aria-label="Descartar"><Ico n="trash" s={16} /></button>
              </div>
            </div>
          ))}
        </div>
      ) : <div className="vazio">Tudo organizado. ♡<span className="small">O que aparecer na cabeça, anote em “Para organizar” e volte aqui depois.</span></div>}

      {org && <Organizar t={org} onFechar={() => setOrg(null)} />}
      {desc && <Confirmar texto={`Descartar “${desc.titulo}”?`} sim="Descartar" onSim={() => { remover('tarefa', desc.id); setDesc(null); toast('Descartado') }} onNao={() => setDesc(null)} />}
    </>
  )
}

const QUANDO = [['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Esta semana'], ['data', 'Escolher dia'], ['planejar', 'Planejar depois']]

function Organizar({ t, onFechar }) {
  const { mudar, criar, remover, lista, toast } = useStore()
  const [tipo, setTipo] = useState('tarefa')
  const [titulo, setTitulo] = useState(t.titulo)
  const [descricao, setDescricao] = useState(t.descricao || '')
  const [proj, setProj] = useState(t.projetoId || '')
  const [quando, setQuando] = useState('planejar')
  const [data, setData] = useState(hoje())
  const [est, setEst] = useState(t.estimativa || 0)
  const [area, setArea] = useState('trab')

  function salvar() {
    const nome = titulo.trim() || t.titulo
    if (tipo === 'projeto') {
      criar('projeto', { nome, area, estado: 'ideia', resultado: descricao, pronto: '', prazo: '', foto: '', metaId: '', paiId: '', ordem: lista('projeto').length, criadoEm: new Date().toISOString() })
      remover('tarefa', t.id)
      toast('Virou ideia de projeto')
    } else {
      const p = { titulo: nome, descricao, projetoId: proj, estimativa: est || 0, entrada: false }
      if (quando === 'semana') Object.assign(p, { data: null, semana: segunda(hoje()) })
      else if (quando === 'planejar') Object.assign(p, { data: null, semana: null })
      else Object.assign(p, { data: quando === 'hoje' ? hoje() : quando === 'amanha' ? addD(hoje(), 1) : data, semana: null })
      mudar('tarefa', t.id, p)
      toast('Organizado: saiu da caixa de entrada')
    }
    onFechar()
  }

  return (
    <Sheet titulo="Organizar" onFechar={onFechar}>
      <div className="toolbar" style={{ marginTop: 0 }}><Seg itens={[['tarefa', 'Virar tarefa'], ['recado', 'Recado'], ['projeto', 'Ideia de projeto']]} valor={tipo} onChange={setTipo} /></div>
      {tipo === 'recado' ? <FormRecado autoFocus={false} botao="Virar recado e tirar da entrada" padrao={{ texto: t.titulo, notas: t.descricao || '' }} onFeito={() => { remover('tarefa', t.id); onFechar() }} /> : <>
      <div className="field"><label htmlFor="or-t">{tipo === 'projeto' ? 'Nome do projeto' : 'Tarefa'}</label><input type="text" id="or-t" value={titulo} onChange={(e) => setTitulo(e.target.value)} /></div>
      <div className="field"><label htmlFor="or-d">{tipo === 'projeto' ? 'Resultado esperado' : 'Descrição'}</label><textarea id="or-d" value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
      {tipo === 'tarefa' ? <>
        <div className="field"><label htmlFor="or-p">Projeto</label><OpcoesProjeto id="or-p" valor={proj} onChange={setProj} /></div>
        <div className="field"><label>Quando</label><SeletorQuando quando={quando} data={data} opcoes={QUANDO} onChange={(k, d) => { setQuando(k); if (d) setData(d) }} />
          {quando === 'planejar' && <span className="sub">Fica em Semana › Blocos › A planejar, pronta para você colocar num dia.</span>}</div>
        <div className="field"><label>Quanto tempo vai levar?</label><Estimativa valor={est} onChange={setEst} /></div>
      </> : (
        <div className="field"><label>Área da vida</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={area === k} onClick={() => setArea(k)}><i className="dot" />{l}</button>)}</div>
          <span className="sub">Vai para Projetos › Ideias. Você ativa quando quiser começar.</span></div>
      )}
      <div className="navrow"><button className="btn" onClick={onFechar}>Agora não</button><button className="btn pri" onClick={salvar}>Salvar e tirar da entrada</button></div>
      </>}
    </Sheet>
  )
}
