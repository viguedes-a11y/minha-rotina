// Ajustes › Avisos do timer: alarme pelo timer do iPhone (atalho) e notificação do Foco.
import { useState } from 'react'
import { useStore } from './store'
import { atalhoLigado, guardarAtalho, nomeAtalho, rodarAtalhoTimer } from './timer'
import { desligarAvisos, estadoAvisos, ligarAvisos, testarAvisos } from './avisos'

export function AvisosTimer() {
  const { toast } = useStore()
  const [atalho, setAtalho] = useState(atalhoLigado)
  const [nome, setNome] = useState(nomeAtalho)
  const [avisos, setAvisos] = useState(estadoAvisos)
  const [passos, setPassos] = useState(false)
  const mudarAtalho = (v) => { setAtalho(v); guardarAtalho(v, nome.trim() || 'Timer Foco') }
  async function mudarNotif(v) {
    if (!v) { desligarAvisos(); setAvisos(estadoAvisos()); toast('Notificações do timer desligadas'); return }
    try {
      const r = await ligarAvisos(); setAvisos(r)
      if (r === 'instalar') toast('No iPhone: Compartilhar › “Adicionar à Tela de Início” e abra o Foco por lá')
      else if (r === 'bloqueados') toast('As notificações estão bloqueadas em Ajustes › Notificações › Foco')
      else if (r === 'sem-suporte') toast('Este navegador não aceita notificações')
    } catch (e) { toast(e.message || 'Não consegui ligar as notificações') }
  }
  async function testarNotif() {
    try { const n = await testarAvisos(); toast(n ? 'Mandei uma notificação de teste' : 'Nenhum aparelho com notificação ligada') } catch { toast('Não consegui mandar o teste') }
  }
  const notifLigada = avisos === 'ligados'
  return (
    <div className="card" style={{ marginTop: 12 }}>
      <h3>Avisos do timer</h3>
      <p className="muted small">Com o Foco fechado ou em outro app, o iPhone não deixa ele tocar som. Use um dos avisos abaixo (ou os dois). Valem para este aparelho.</p>

      <label className="aviso-op"><input type="checkbox" checked={atalho} onChange={(e) => mudarAtalho(e.target.checked)} />
        <span><b>Alarme pelo timer do iPhone</b><span className="small muted">Ao começar um foco, tarefa de casa ou descanso, o Foco roda o atalho e o Relógio do iPhone toca no fim, como um alarme.</span></span></label>
      {atalho && (
        <div className="aviso-det">
          <div className="field"><label htmlFor="at-n">Nome do atalho</label><input type="text" id="at-n" value={nome} onChange={(e) => setNome(e.target.value)} onBlur={() => guardarAtalho(true, nome.trim() || 'Timer Foco')} /></div>
          <div className="row-actions">
            <button className="btn sm" onClick={() => { guardarAtalho(true, nome.trim() || 'Timer Foco'); rodarAtalhoTimer(1, true) }}>Testar (timer de 1 min)</button>
            <button className="btn sm" onClick={() => setPassos(!passos)}>{passos ? 'Esconder' : 'Como criar o atalho'}</button>
          </div>
          {passos && (
            <ol className="small passos-atalho">
              <li>Abra o app <b>Atalhos</b> e toque em <b>+</b> para criar um atalho novo.</li>
              <li>No nome do atalho (no alto), escreva exatamente <b>{nome.trim() || 'Timer Foco'}</b>.</li>
              <li>Toque em <b>Adicionar ação</b>, procure <b>Iniciar Timer</b> (do app Relógio) e toque nela.</li>
              <li>Na ação, toque no tempo e escolha a variável <b>Entrada do Atalho</b>. Deixe a unidade em <b>minutos</b>.</li>
              <li>Toque em <b>OK</b> para salvar. Volte aqui e toque em <b>Testar</b>: o Relógio deve começar um timer de 1 minuto.</li>
            </ol>
          )}
          <p className="small muted" style={{ margin: '6px 0 0' }}>Se você pausar ou parar no Foco, o timer do iPhone continua: pare também no Relógio.</p>
        </div>
      )}

      <label className="aviso-op"><input type="checkbox" checked={notifLigada} onChange={(e) => mudarNotif(e.target.checked)} disabled={avisos === 'sem-suporte'} />
        <span><b>Notificação do Foco</b><span className="small muted">{avisos === 'instalar' ? 'No iPhone, precisa do Foco na tela de início (Compartilhar › Adicionar à Tela de Início) e abrir por lá.' : avisos === 'bloqueados' ? 'Bloqueadas no iPhone: libere em Ajustes › Notificações › Foco.' : 'Chega no fim do período; tocando nela, o Foco abre na escolha do próximo passo.'}</span></span></label>
      {notifLigada && <div className="aviso-det"><button className="btn sm" onClick={testarNotif}>Testar notificação</button></div>}
    </div>
  )
}
