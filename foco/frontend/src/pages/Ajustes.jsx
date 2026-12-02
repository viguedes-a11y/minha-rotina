import { useState } from 'react'
import { useStore } from '../store'
import { api, getToken } from '../api'
import { Confirmar, Head, Ico } from '../ui'
import { AvisosTimer } from '../alarmes'

export default function Ajustes({ onMapa, onSair }) {
  const { lista, carregar, toast } = useStore()
  const [arquivo, setArquivo] = useState(null)
  const total = ['projeto', 'tarefa', 'meta', 'habito', 'registro_habito', 'revisao', 'bloco', 'marco'].reduce((n, t) => n + lista(t).length, 0)

  async function baixar() {
    try {
      const r = await fetch('/api/exportar', { headers: { Authorization: 'Bearer ' + getToken() } })
      if (!r.ok) throw new Error()
      const blob = await r.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `foco-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    } catch { toast('Não consegui gerar a cópia agora.') }
  }
  async function restaurar() {
    try {
      const dados = JSON.parse(await arquivo.text())
      await api.importar(dados)
      setArquivo(null)
      await carregar()
      toast('Cópia restaurada')
    } catch (e) { setArquivo(null); toast(e.message || 'Arquivo inválido.') }
  }

  return (
    <>
      <Head eyebrow="Foco" titulo="Ajustes" q="Seus dados ficam salvos no servidor" onMapa={onMapa} />
      <div className="card">
        <h3>Cópia de segurança</h3>
        <p className="muted small">Tudo o que você registra fica guardado no banco de dados do Foco e aparece igual no celular e no computador. De vez em quando, baixe uma cópia para guardar com você. Hoje são {total} registros.</p>
        <div className="row-actions" style={{ marginTop: 12 }}>
          <button className="btn pri" onClick={baixar}>Baixar cópia</button>
          <label className="btn" style={{ cursor: 'pointer' }}>Restaurar uma cópia<input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => { setArquivo(e.target.files[0] || null); e.target.value = '' }} /></label>
        </div>
      </div>
      <AvisosTimer />
      <div className="card" style={{ marginTop: 12 }}>
        <h3>Instalar no celular</h3>
        <p className="muted small">No iPhone, abra o Foco no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”. No Android, abra no Chrome e toque em “Instalar app”. Ele abre como um aplicativo, sem a barra do navegador.</p>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h3>Sair</h3>
        <p className="muted small">Sai só deste aparelho. Seus dados continuam salvos.</p>
        <button className="btn" style={{ marginTop: 10 }} onClick={onSair}><Ico n="left" /> Sair</button>
      </div>
      {arquivo && <Confirmar texto="Restaurar esta cópia substitui tudo o que está no Foco agora pelo conteúdo do arquivo. Quer continuar?" sim="Restaurar" onSim={restaurar} onNao={() => setArquivo(null)} />}
    </>
  )
}
