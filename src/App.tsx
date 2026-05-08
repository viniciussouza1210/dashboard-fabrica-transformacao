import { useEffect, useMemo } from 'react'
import { useDashboardStore } from './store/dashboardStore'
import { COLUMN_MAP, DEFAULT_XLSX_URL } from './lib/columnMap'
import { Header } from './components/layout/Header'
import { FilterBar } from './components/layout/FilterBar'
import { EspecificacoesFuncionais } from './components/sections/EspecificacoesFuncionais'
import { Desenvolvimentos } from './components/sections/Desenvolvimentos'
import { Recursos } from './components/sections/Recursos'
import { Defeitos } from './components/sections/Defeitos'

export function App() {
  const allRows     = useDashboardStore(s => s.allRows)
  const calmRows    = useDashboardStore(s => s.calmRows)
  const currentFrente  = useDashboardStore(s => s.currentFrente)
  const setCurrentFrente = useDashboardStore(s => s.setCurrentFrente)
  const loadFromUrl = useDashboardStore(s => s.loadFromUrl)
  const loadFile    = useDashboardStore(s => s.loadFile)
  const loadStatus  = useDashboardStore(s => s.loadStatus)
  const loadMessage = useDashboardStore(s => s.loadMessage)

  useEffect(() => {
    loadFromUrl(DEFAULT_XLSX_URL)
  }, [loadFromUrl])

  const activeRows = useMemo(() => {
    if (!currentFrente.length) return allRows
    const set = new Set(currentFrente)
    return allRows.filter(r => set.has(String(r[COLUMN_MAP.frente] ?? '').trim()))
  }, [allRows, currentFrente])

  const frentes = useMemo(() =>
    [...new Set(allRows.map(r => String(r[COLUMN_MAP.frente] ?? '').trim()).filter(Boolean))].sort(),
    [allRows],
  )

  if (loadStatus === 'loading') {
    return (
      <>
        <Header />
        <div className="app-loading">
          <div className="app-loading-spinner" />
          <p className="app-loading-text">Carregando planilha…</p>
        </div>
      </>
    )
  }

  if ((loadStatus === 'error' || loadStatus === 'idle') && !allRows.length) {
    return (
      <>
        <Header />
        <div className="app-empty">
          <div className="app-empty-icon">📊</div>
          <h2 className="app-empty-title">Nenhuma planilha carregada</h2>
          {loadMessage && (
            <p className="app-empty-desc">{loadMessage}</p>
          )}
          <label className="app-empty-btn">
            Selecionar planilha (.xlsx)
            <input
              type="file"
              accept=".xlsx,.xls"
              style={{ display: 'none' }}
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) loadFile(f)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <main>
        <FilterBar frentes={frentes} currentFrente={currentFrente} onChange={setCurrentFrente} />
        <EspecificacoesFuncionais rows={activeRows} />
        <Desenvolvimentos rows={activeRows} />
        <Recursos rows={activeRows} />
        <Defeitos calmRows={calmRows} />
      </main>
    </>
  )
}
