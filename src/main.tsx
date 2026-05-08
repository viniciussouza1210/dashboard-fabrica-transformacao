import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import ChartDataLabels from 'chartjs-plugin-datalabels'
import './index.css'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'

try {
  Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ChartDataLabels)

  // Global defaults — applied to every chart
  const font = { family: "'Inter', 'Segoe UI', system-ui, sans-serif", size: 11 }
  Chart.defaults.font.family = font.family
  Chart.defaults.font.size   = font.size
  Chart.defaults.color       = '#64748b'

  Chart.defaults.plugins.legend.labels.boxWidth  = 10
  Chart.defaults.plugins.legend.labels.boxHeight = 10
  Chart.defaults.plugins.legend.labels.padding   = 14
  Chart.defaults.plugins.legend.labels.usePointStyle = true
  Chart.defaults.plugins.legend.labels.pointStyle    = 'circle'

  Chart.defaults.plugins.tooltip.backgroundColor = '#0f172a'
  Chart.defaults.plugins.tooltip.titleColor      = '#f1f5f9'
  Chart.defaults.plugins.tooltip.bodyColor       = '#94a3b8'
  Chart.defaults.plugins.tooltip.padding         = 10
  Chart.defaults.plugins.tooltip.cornerRadius    = 8
  Chart.defaults.plugins.tooltip.borderColor     = '#1e293b'
  Chart.defaults.plugins.tooltip.borderWidth     = 1
  Chart.defaults.plugins.tooltip.titleFont       = { ...font, weight: 600 }
  Chart.defaults.plugins.tooltip.bodyFont        = font
} catch (e) {
  console.error('[Chart.js] Setup failed:', e)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
