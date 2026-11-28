import { useState } from 'react'
import { useStore } from '../store'
import { AREAS, addD, cicloAtual, curto, execucao, hoje, porOrdem, progressoProjeto } from '../util'
import { Bar, Head, Ico, Img, Sheet, Tag } from '../ui'

export default function Ciclo({ onMapa, ir }) {
  const { lista, criar, mudar } = useStore()
  const [novo, setNovo] = useState(false)
  const [meta, setMeta] = useState(null)
  const ciclos = lista('ciclo').sort((a, b) => (a.inicio < b.inicio ? -1 : 1))
  const c = cicloAtual(ciclos, hoje())
  const ciclo = c.ciclo || c.proximo
  const tarefas = lista('tarefa')
  const ativos = lista('projeto').filter((p) => p.estado === 'ativo' && !p.paiId).sort(porOrdem)

  if (!ciclo) {
    return (
      <>
        <Head eyebrow="Ciclos de 12 semanas" titulo="Ciclo" q="O que vou priorizar" onMapa={onMapa} />
        <div className="vazio">Nenhum ciclo planejado.<button className="btn sm pri" onClick={() => setNovo(true)}><Ico n="plus" /> Criar ciclo</button></div>
        {novo && <NovoCiclo ciclos={ciclos} onFechar={() => setNovo(false)} />}
      </>
    )
  }
  const fim = addD(ciclo.inicio, 83)
  const comecou = !!c.ciclo
  const semanas = Array.from({ length: 12 }, (_, i) => addD(ciclo.inicio, i * 7))
  const vals = semanas.map((s) => (s <= hoje() ? execucao(tarefas, s) : null))
  const feitas = vals.filter((v) => v && v.n > 0)
  const media = feitas.length ? Math.round(feitas.reduce((a, v) => a + v.pct, 0) / feitas.length) : 0
  const metas = ciclo.metas || []
  const salvarMetas = (lst) => mudar('ciclo', ciclo.id, { metas: lst })

  return (
    <>
      <Head eyebrow={`${ciclo.nome} · ${curto(ciclo.inicio)} a ${curto(fim)}`} titulo={comecou ? `Semana ${c.semana} de 12` : 'Próximo ciclo'} q="O que vou priorizar" onMapa={onMapa}
        botoes={<button className="rbtn" onClick={() => setNovo(true)} aria-label="Novo ciclo" title="Novo ciclo"><Ico n="plus" /></button>} />
      {!comecou && <div className="card" style={{ marginBottom: 12 }}><b style={{ fontWeight: 600 }}>Começa em {curto(ciclo.inicio)}.</b> <span className="muted">Use estes dias para escolher as metas do ciclo e os projetos que entram nele.</span></div>}
      <div className="card">
        <div className="bigs">
          <div><span className="eyebrow">Esta semana</span><b className="num">{comecou ? execucao(tarefas, semanas[c.semana - 1]).pct : 0}%</b></div>
          <div><span className="eyebrow">Média do ciclo</span><b className="num">{media}%</b></div>
          <div className="small muted" style={{ marginLeft: 'auto' }}>meta de execução: 85%</div>
        </div>
        <div className="weeks" role="img" aria-label="Execução por semana do ciclo">
          {Array.from({ length: 13 }, (_, i) => {
            const v = vals[i], cur = comecou && i + 1 === c.semana, r13 = i === 12, fut = !r13 && !v
            return <div key={i} className={`wk ${cur ? 'cur' : ''} ${fut ? 'fut' : ''} ${r13 ? 'r13' : ''}`}><span className="v">{v && v.n ? v.pct : ''}</span><div className="col" style={{ height: v ? v.pct * 1.1 : 0 }} /><span className="n">{i + 1}</span></div>
          })}
          <div className="goalline" style={{ bottom: 85 * 1.1 + 32 }}><span>85%</span></div>
        </div>
        <p className="small muted" style={{ margin: '10px 0 0' }}>Semana 13 ({curto(addD(ciclo.inicio, 84))} a {curto(addD(ciclo.inicio, 90))}): revisão do ciclo, celebração e planejamento do próximo.</p>
      </div>

      <h2>Metas do ciclo <span className="aux">o que precisa estar pronto em 12 semanas</span></h2>
      <div className="grid1 cols2">
        {metas.map((m, i) => (
          <div key={i} className={`card meta-c a-${m.area}`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="row-actions" style={{ justifyContent: 'space-between' }}><Tag a={m.area} /><button className="iconbtn" onClick={() => setMeta({ ...m, i })} aria-label="Editar meta"><Ico n="pen" s={15} /></button></div>
            <span className="nm" style={{ fontFamily: 'var(--serif)', fontSize: 19 }}>{m.nome}</span>
            <Bar v={m.progresso} a={m.area} /><span className="ln num">{m.progresso || 0}%</span>
          </div>
        ))}
        <button className="gcard add" onClick={() => setMeta({ nome: '', area: 'vida', progresso: 0, i: -1 })}><Ico n="plus" /> Meta do ciclo</button>
      </div>

      <h2>Projetos ativos <span className="aux">em ordem de prioridade</span></h2>
      <div className="plist">
        {ativos.map((p) => { const v = progressoProjeto(tarefas, p.id); return (
          <button key={p.id} className={`pcard a-${p.area}`} style={{ textAlign: 'left' }} onClick={() => ir('projetos')}>
            {p.foto ? <Img src={p.foto} /> : <div style={{ width: 64, height: 64, borderRadius: 14, background: 'var(--t)' }} />}
            <div className="pm"><span className="pn">{p.nome}</span><div className="row"><Bar v={v || 0} a={p.area} /><span className="num">{v == null ? '—' : v + '%'}</span></div></div><span />
          </button>) })}
      </div>
      <div className="notice"><Img className="ph" src="/fotos/diario.jpg" /><div className="t"><b style={{ fontWeight: 600 }}>Revisão semanal</b><div className="small muted">Feche a semana e planeje a próxima.</div></div><button className="btn pri sm" onClick={() => ir('revisao')}>Fazer agora</button></div>

      {novo && <NovoCiclo ciclos={ciclos} onFechar={() => setNovo(false)} />}
      {meta && <Sheet titulo={meta.i < 0 ? 'Nova meta do ciclo' : 'Meta do ciclo'} onFechar={() => setMeta(null)}>
        <div className="field"><label htmlFor="mc-n">Meta</label><input type="text" id="mc-n" value={meta.nome} onChange={(e) => setMeta({ ...meta, nome: e.target.value })} autoFocus /></div>
        <div className="field"><label>Área</label><div className="chips">{Object.entries(AREAS).map(([k, l]) => <button key={k} type="button" className={`chip a-${k}`} aria-pressed={meta.area === k} onClick={() => setMeta({ ...meta, area: k })}><i className="dot" />{l}</button>)}</div></div>
        <div className="field"><label htmlFor="mc-p">Progresso: {meta.progresso || 0}%</label><input type="range" id="mc-p" min="0" max="100" step="5" value={meta.progresso || 0} onChange={(e) => setMeta({ ...meta, progresso: +e.target.value })} /></div>
        <div className="navrow">
          {meta.i >= 0 ? <button className="btn danger" onClick={() => { salvarMetas(metas.filter((_, j) => j !== meta.i)); setMeta(null) }}><Ico n="trash" /> Remover</button> : <span />}
          <button className="btn pri" onClick={() => { if (!meta.nome.trim()) return; const { i, ...m } = meta; salvarMetas(i < 0 ? [...metas, m] : metas.map((x, j) => (j === i ? m : x))); setMeta(null) }}>Salvar</button>
        </div>
      </Sheet>}
    </>
  )

}

function NovoCiclo({ ciclos, onFechar }) {
  const { criar } = useStore()
  const ultimo = ciclos[ciclos.length - 1]
  const [inicio, setInicio] = useState(ultimo ? addD(ultimo.inicio, 91) : hoje())
  const [nome, setNome] = useState('Ciclo ' + (ciclos.length + 1))
  return (
    <Sheet titulo="Novo ciclo" onFechar={onFechar}>
      <div className="field"><label htmlFor="nc-n">Nome</label><input type="text" id="nc-n" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
      <div className="field"><label htmlFor="nc-i">Começa em (de preferência numa segunda)</label><input type="date" id="nc-i" value={inicio} onChange={(e) => setInicio(e.target.value)} /></div>
      <p className="small muted">12 semanas de execução e 1 de revisão: termina em {curto(addD(inicio, 90))}.</p>
      <div className="navrow"><span /><button className="btn pri" onClick={() => { criar('ciclo', { nome, inicio, metas: [] }); onFechar() }}>Criar</button></div>
    </Sheet>
  )
}
