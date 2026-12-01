import { useState } from 'react'
import { useStore } from '../store'
import { MetasCiclo } from './Hoje'
import { EditarSemana, MetasSemana, useTemaSemana } from '../semanas'
import { AREAS, addD, cicloAtual, curto, execucao, fimCiclo, hoje, porOrdem, progressoProjeto, segunda, semanasCiclo } from '../util'
import { Bar, Confirmar, FotoBotao, Head, Ico, Img, Sheet, Tag, corVars } from '../ui'

export default function Ciclo({ onMapa, ir }) {
  const { lista, mudar } = useStore()
  const [form, setForm] = useState(null)
  const [meta, setMeta] = useState(null)
  const [verId, setVerId] = useState(null)
  const [semEd, setSemEd] = useState(null)
  const T = useTemaSemana()
  const ciclos = lista('ciclo').sort((a, b) => (a.inicio < b.inicio ? -1 : 1))
  const c = cicloAtual(ciclos, hoje())
  const ciclo = ciclos.find((x) => x.id === verId) || c.ciclo || c.proximo
  const tarefas = lista('tarefa')
  const ativos = lista('projeto').filter((p) => p.estado === 'ativo' && !p.paiId).sort(porOrdem)

  if (!ciclo) {
    return (
      <>
        <Head eyebrow="Ciclos" titulo="Ciclo" q="O que vou priorizar" onMapa={onMapa} />
        <div className="vazio">Nenhum ciclo planejado.<button className="btn sm pri" onClick={() => setForm({})}><Ico n="plus" /> Criar ciclo</button></div>
        {form && <FormCiclo c={form} ciclos={ciclos} onFechar={() => setForm(null)} />}
      </>
    )
  }
  const fim = fimCiclo(ciclo)
  const total = semanasCiclo(ciclo)
  const padrao = !ciclo.fim
  const emCurso = hoje() >= ciclo.inicio && hoje() <= fim
  const semAtual = emCurso ? Math.round((new Date(segunda(hoje()) + 'T12:00') - new Date(segunda(ciclo.inicio) + 'T12:00')) / 604800000) + 1 : 0
  const semanas = Array.from({ length: total }, (_, i) => addD(segunda(ciclo.inicio), i * 7))
  const vals = semanas.map((s) => (s <= hoje() ? execucao(tarefas, s) : null))
  const feitas = vals.filter((v) => v && v.n > 0)
  const media = feitas.length ? Math.round(feitas.reduce((a, v) => a + v.pct, 0) / feitas.length) : 0
  const metas = ciclo.metas || []
  const salvarMetas = (lst) => mudar('ciclo', ciclo.id, { metas: lst })
  const idx = ciclos.findIndex((x) => x.id === ciclo.id)
  const titulo = emCurso ? (padrao && semAtual === 13 ? 'Semana de revisão' : `Semana ${semAtual} de ${padrao ? 12 : total}`) : hoje() < ciclo.inicio ? 'Próximo ciclo' : 'Ciclo encerrado'

  return (
    <>
      <Head eyebrow={`${ciclo.nome} · ${curto(ciclo.inicio)} a ${curto(fim)}`} titulo={titulo} q="O que vou priorizar" onMapa={onMapa}
        botoes={<>
          <button className="rbtn" onClick={() => setForm(ciclo)} aria-label="Editar ciclo" title="Editar ciclo"><Ico n="pen" /></button>
          <button className="rbtn" onClick={() => setForm({})} aria-label="Novo ciclo" title="Novo ciclo"><Ico n="plus" /></button>
        </>} />
      {ciclos.length > 1 && (
        <div className="toolbar" style={{ marginTop: -8 }}>
          <button className="btn sm" disabled={idx <= 0} onClick={() => setVerId(ciclos[idx - 1].id)} aria-label="Ciclo anterior"><Ico n="left" /></button>
          <span className="small muted">ciclo {idx + 1} de {ciclos.length}</span>
          <button className="btn sm" disabled={idx >= ciclos.length - 1} onClick={() => setVerId(ciclos[idx + 1].id)} aria-label="Próximo ciclo"><Ico n="right" /></button>
        </div>
      )}

      {/* O ciclo é representado pelas 3 fotos das suas metas (as mesmas do alto de Hoje). */}
      <MetasCiclo ciclo={ciclo} />
      <div className="card" style={{ marginTop: 12 }}>
        <div className="row-actions" style={{ justifyContent: 'space-between' }}><span className="eyebrow">Resultado esperado</span><button className="btn sm" onClick={() => setForm(ciclo)}><Ico n="pen" /> {ciclo.resultado ? 'Editar' : 'Escrever'}</button></div>
        <p className="statement" style={{ marginTop: 8, fontSize: 20 }}>{ciclo.resultado || <span className="muted" style={{ fontSize: 16 }}>O que precisa estar pronto até {curto(fim)}? Toque em “Escrever”.</span>}</p>
      </div>

      <h2>Execução por semana</h2>
      <div className="card">
        <div className="bigs">
          <div><span className="eyebrow">Esta semana</span><b className="num">{emCurso ? execucao(tarefas, segunda(hoje())).pct : 0}%</b></div>
          <div><span className="eyebrow">Média do ciclo</span><b className="num">{media}%</b></div>
          <div className="small muted" style={{ marginLeft: 'auto' }}>meta: 85% das tarefas da semana</div>
        </div>
        <div className="weeks" style={{ gridTemplateColumns: `repeat(${total},minmax(0,1fr))` }} role="img" aria-label="Execução por semana do ciclo">
          {semanas.map((s, i) => {
            const v = vals[i], cur = emCurso && i + 1 === semAtual, r13 = padrao && i === 12, fut = !r13 && !v
            return <div key={s} className={`wk ${cur ? 'cur' : ''} ${fut ? 'fut' : ''} ${r13 ? 'r13' : ''}`} title={'Semana de ' + curto(s)}><span className="v">{v && v.n ? v.pct : ''}</span><div className="col" style={{ height: v ? v.pct * 1.1 : 0 }} /><span className="n">{i + 1}</span></div>
          })}
          <div className="goalline" style={{ bottom: 85 * 1.1 + 32 }}><span>85%</span></div>
        </div>
        <p className="small muted" style={{ margin: '10px 0 0' }}>Cada coluna é uma semana (de segunda a domingo) e mostra quantas das tarefas planejadas foram feitas.{padrao ? ' A semana 13 é de revisão e celebração.' : ''}</p>
      </div>

      <h2>Metas do ciclo <span className="aux">o que precisa estar pronto até {curto(fim)}</span></h2>
      <div className="grid1 cols2">
        {metas.map((m, i) => (
          <div key={i} className={`card a-${m.area}`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="row-actions" style={{ justifyContent: 'space-between' }}><Tag a={m.area} /><button className="iconbtn" onClick={() => setMeta({ ...m, i })} aria-label="Editar meta"><Ico n="pen" s={15} /></button></div>
            <span style={{ fontFamily: 'var(--serif)', fontSize: 20 }}>{m.nome}</span>
            <Bar v={m.progresso} a={m.area} /><span className="ln num">{m.progresso || 0}%</span>
          </div>
        ))}
        <button className="gcard add" onClick={() => setMeta({ nome: '', area: 'vida', progresso: 0, i: -1 })}><Ico n="plus" /> Meta do ciclo</button>
      </div>

      <h2>Semanas do ciclo <span className="aux">as 3 metas de cada semana</span></h2>
      <div className="sem-ciclo">
        {semanas.map((s, i) => {
          const cur = emCurso && i + 1 === semAtual
          const r13 = padrao && i === 12
          return (
            <div key={s} className={'card sem-ciclo-c' + (cur ? ' cur' : '')}>
              <div className="sem-ciclo-cab">
                <b>Semana {i + 1}{r13 ? ' · revisão' : ''}</b><span className="small muted">{curto(s)} a {curto(addD(s, 6))}{cur ? ' · esta semana' : ''}</span>
                <button className="iconbtn" style={{ marginLeft: 'auto' }} onClick={() => setSemEd(s)} aria-label={'Editar metas da semana ' + (i + 1)}><Ico n="pen" s={14} /></button>
              </div>
              <MetasSemana metas={T.metasDe(s)} onMudar={(l) => T.salvarMetas(s, l)} onEditar={() => setSemEd(s)} semTitulo vazio="✎ Escrever as 3 metas desta semana" />
            </div>
          )
        })}
      </div>
      {semEd && <EditarSemana titulo={'Semana de ' + curto(semEd) + ' a ' + curto(addD(semEd, 6))} foto={T.fotoDe(semEd)} metas={T.metasDe(semEd)} onFoto={(u) => T.salvarFoto(semEd, u)} onMetas={(l) => T.salvarMetas(semEd, l)} onFechar={() => setSemEd(null)} />}

      <h2>Projetos ativos <span className="aux">em ordem de prioridade</span></h2>
      <div className="plist">
        {ativos.map((p) => { const v = progressoProjeto(tarefas, p.id); return (
          <button key={p.id} className={`pcard a-${p.area}`} style={{ textAlign: 'left', ...corVars(p.cor) }} onClick={() => { location.hash = 'p-' + p.id }}>
            {p.foto ? <Img src={p.foto} /> : <div style={{ width: 64, height: 64, borderRadius: 14, background: 'var(--t)' }} />}
            <div className="pm"><span className="pn">{p.nome}</span><div className="row"><Bar v={v || 0} a={p.area} /><span className="num">{v == null ? '—' : v + '%'}</span></div></div><span />
          </button>) })}
      </div>

      {form && <FormCiclo c={form} ciclos={ciclos} onFechar={() => setForm(null)} />}
      {meta && <Sheet titulo={meta.i < 0 ? 'Nova meta do ciclo' : 'Meta do ciclo'} onFechar={() => setMeta(null)}>
        <div className="field"><label htmlFor="mc-n">Meta</label><input type="text" id="mc-n" value={meta.nome} onChange={(e) => setMeta({ ...meta, nome: e.target.value })} autoFocus /></div>
        <div className="field"><label>Área</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={meta.area === k} onClick={() => setMeta({ ...meta, area: k })}><i className="dot" />{l}</button>)}</div></div>
        <div className="field"><label>Foto que representa <span className="small muted" style={{ fontWeight: 400 }}>(aparece em Hoje)</span></label><div className="inline">{meta.foto && <Img src={meta.foto} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} />}<FotoBotao onFoto={(u) => setMeta({ ...meta, foto: u })} rotulo={meta.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
        <div className="field"><label htmlFor="mc-p">Progresso: {meta.progresso || 0}%</label><input type="range" id="mc-p" min="0" max="100" step="5" value={meta.progresso || 0} onChange={(e) => setMeta({ ...meta, progresso: +e.target.value })} /></div>
        <div className="navrow">
          {meta.i >= 0 ? <button className="btn danger" onClick={() => { salvarMetas(metas.filter((_, j) => j !== meta.i)); setMeta(null) }}><Ico n="trash" /> Remover</button> : <span />}
          <button className="btn pri" onClick={() => { if (!meta.nome.trim()) return; const { i, ...m } = meta; salvarMetas(i < 0 ? [...metas, m] : metas.map((x, j) => (j === i ? m : x))); setMeta(null) }}>Salvar</button>
        </div>
      </Sheet>}
    </>
  )
}

function FormCiclo({ c, ciclos, onFechar }) {
  const { criar, mudar, remover } = useStore()
  const novo = !c.id
  const ultimo = ciclos[ciclos.length - 1]
  const ini0 = c.inicio || (ultimo ? addD(fimCiclo(ultimo), 1) : hoje())
  const [f, setF] = useState(() => ({ nome: c.nome || 'Ciclo ' + (ciclos.length + 1), inicio: ini0, fim: c.id ? fimCiclo(c) : addD(ini0, 90), resultado: c.resultado || '', foto: c.foto || '' }))
  const [conf, setConf] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  function salvar() {
    if (!f.nome.trim() || !f.inicio || !f.fim || f.fim < f.inicio) return
    const dados = { ...f, nome: f.nome.trim() }
    if (novo) criar('ciclo', { ...dados, metas: [] })
    else mudar('ciclo', c.id, dados)
    onFechar()
  }
  if (conf) return <Confirmar texto={`Excluir “${c.nome}”?`} onSim={() => { remover('ciclo', c.id); onFechar() }} onNao={() => setConf(false)} />
  return (
    <Sheet titulo={novo ? 'Novo ciclo' : 'Editar ciclo'} onFechar={onFechar}>
      <div className="field"><label htmlFor="fc-n">Nome</label><input type="text" id="fc-n" value={f.nome} onChange={(e) => set('nome', e.target.value)} /></div>
      <div className="field"><label>Período</label><div className="inline">
        <input type="date" value={f.inicio} onChange={(e) => set('inicio', e.target.value)} aria-label="Começa em" style={{ maxWidth: 170 }} /> até
        <input type="date" value={f.fim} onChange={(e) => set('fim', e.target.value)} aria-label="Termina em" style={{ maxWidth: 170 }} />
      </div><span className="sub">O método usa 12 semanas + 1 de revisão (91 dias), mas você pode escolher outro período.</span>
        <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => set('fim', addD(f.inicio, 90))}>Usar 12 + 1 semanas</button></div>
      <div className="field"><label htmlFor="fc-r">Resultado esperado</label><textarea id="fc-r" value={f.resultado} onChange={(e) => set('resultado', e.target.value)} placeholder="O que precisa estar pronto no fim deste ciclo?" /></div>
      <div className="field"><label>Foto de capa</label><div className="inline">{f.foto && <Img src={f.foto} style={{ width: 80, height: 56, borderRadius: 10, objectFit: 'cover' }} />}<FotoBotao onFoto={(u) => set('foto', u)} rotulo={f.foto ? 'Trocar foto' : 'Escolher foto'} estilo={{ border: '1px solid var(--line)' }} /></div></div>
      <div className="navrow">{!novo ? <button className="btn danger" onClick={() => setConf(true)}><Ico n="trash" /> Excluir</button> : <span />}<button className="btn pri" onClick={salvar}>{novo ? 'Criar' : 'Salvar'}</button></div>
    </Sheet>
  )
}
