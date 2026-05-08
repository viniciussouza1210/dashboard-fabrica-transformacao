import { useRef } from 'react'
import { useDashboardStore } from '../../store/dashboardStore'

export function Header() {
  const { fileName, loadFile } = useDashboardStore()
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <header>
      <div>
        <h1>Dashboard Fábrica de Software</h1>
        <span>Visão executiva • Especificações Funcionais, Desenvolvimentos e Capacidade</span>
      </div>
      <div className="right">
        <div className="badge">
          Data base:
          <span style={{ marginLeft: 4, fontWeight: 600 }}>
            {new Date().toLocaleDateString('pt-BR')}
          </span>
        </div>
        {fileName && <span className="badge-label">{fileName}</span>}
        <button
          className="badge badge-ghost"
          type="button"
          onClick={() => inputRef.current?.click()}
        >
          Carregar planilha
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: 'none' }}
          onChange={e => {
            const f = e.target.files?.[0]
            if (f) loadFile(f)
            e.target.value = ''
          }}
        />
      </div>
    </header>
  )
}
