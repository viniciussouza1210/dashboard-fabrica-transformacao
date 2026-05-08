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
  const { allRows, calmRows, currentFrente, setCurrentFrente, loadFromUrl, loadStatus, loadMessage } = useDashboardStore()

  useEffect(() => {
    loadFromUrl(DEFAULT_XLSX_URL)
  }, [loadFromUrl])

  const activeRows = useMemo(() => {
    if (!currentFrente) return allRows
    return allRows.filter(r => String(r[COLUMN_MAP.frente] ?? '').trim() === currentFrente)
  }, [allRows, currentFrente])

  const frentes = useMemo(() =>
    [...new Set(allRows.map(r => String(r[COLUMN_MAP.frente] ?? '').trim()).filter(Boolean))].sort(),
    [allRows],
  )

  return (
    <>
      <Header />
      <main>
        <FilterBar frentes={frentes} currentFrente={currentFrente} onChange={setCurrentFrente} />

        <EspecificacoesFuncionais rows={activeRows} />
        <Desenvolvimentos rows={activeRows} />
        <Recursos rows={activeRows} />
        <Defeitos calmRows={calmRows} />

        {loadStatus !== 'idle' && loadMessage && (
          <div id="messages" className={loadStatus === 'error' ? 'error' : 'loading'}>
            {loadMessage}
          </div>
        )}
      </main>
    </>
  )
}
