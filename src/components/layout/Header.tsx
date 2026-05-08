import { useRef } from 'react'
import { useDashboardStore } from '../../store/dashboardStore'

export function Header() {
  const fileName   = useDashboardStore(s => s.fileName)
  const loadStatus = useDashboardStore(s => s.loadStatus)
  const loadFile   = useDashboardStore(s => s.loadFile)
  const inputRef   = useRef<HTMLInputElement>(null)

  const shortName = fileName ? (fileName.split(/[\\/]/).pop() ?? fileName) : ''

  const today = new Date()
  const dateStr = today.toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  })

  return (
    <header>
      <div className="header-left">
        <div className="header-logo">DF</div>
        <div>
          <div className="header-app-name">Dashboard Fábrica de Software</div>
          <div className="header-app-sub">Fábrica de Software · Visão Executiva</div>
        </div>
      </div>

      <div className="header-center">
        <div className="header-date-big">{dateStr}</div>
      </div>

      <div className="header-right">
        {loadStatus === 'loaded' && shortName && (
          <div className="header-file-info">
            <div className="header-file-label">Planilha carregada</div>
            <div className="header-file-name" title={fileName}>{shortName}</div>
          </div>
        )}

        <button
          className="header-btn"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loadStatus === 'loading'}
        >
          ↑ {loadStatus === 'loading' ? 'Carregando…' : 'Importar planilha'}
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
