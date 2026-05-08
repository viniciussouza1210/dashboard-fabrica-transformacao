import { useMemo } from 'react'
import { Bar } from 'react-chartjs-2'
import type { ChartOptions, ActiveElement, ChartEvent } from 'chart.js'
import type { Context } from 'chartjs-plugin-datalabels'
import { COLUMN_MAP, STATUS_ORDER } from '../../../lib/columnMap'
import { getStatusColor } from '../../../lib/colorUtils'
import type { Row } from '../../../types'

interface EFChartsProps {
  efConc: Row[]
  allRows: Row[]
  onDetailOpen: (rows: Row[], description: string, key: string) => void
}

function buildFrentesData(
  rows: Row[],
  statusList: string[],
): {
  labels: string[]
  frenteAgg: Map<string, Record<string, number>>
  totalsPorFrente: number[]
} {
  const frenteAgg = new Map<string, Record<string, number>>()

  rows.forEach(r => {
    const f = String(r[COLUMN_MAP.frente] ?? '').trim()
    if (!f) return
    const st = String(r[COLUMN_MAP.efStatus] ?? '').trim() || 'Sem status'
    if (!frenteAgg.has(f)) frenteAgg.set(f, {})
    const c = frenteAgg.get(f)!
    c[st] = (c[st] || 0) + 1
  })

  const labels = [...frenteAgg.entries()]
    .map(([f, c]) => ({ f, total: statusList.reduce((a, s) => a + (c[s] || 0), 0) }))
    .sort((a, b) => b.total - a.total || a.f.localeCompare(b.f, 'pt-BR'))
    .map(x => x.f)

  const totalsPorFrente = labels.map(f =>
    statusList.reduce((acc, s) => acc + (frenteAgg.get(f)?.[s] || 0), 0),
  )

  return { labels, frenteAgg, totalsPorFrente }
}

function buildChartOptions(
  labels: string[],
  totalsPorFrente: number[],
  datasets: { label: string }[],
  chartRows: Row[],
  onDetailOpen: EFChartsProps['onDetailOpen'],
  chartId: string,
): ChartOptions<'bar'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
      tooltip: {
        callbacks: {
          label: c => `${c.dataset.label}: ${c.parsed.y ?? 0} demandas`,
        },
      },
      datalabels: {
        anchor: 'center',
        align: 'center',
        color: '#ffffff',
        clamp: true,
        font: { size: 9, weight: 600 },
        formatter: (value: number, context: Context) => {
          const total = totalsPorFrente[context.dataIndex] || 0
          if (!total || !value) return ''
          const perc = Math.round((value / total) * 100)
          return `${value} (${perc}%)`
        },
      },
    },
    scales: {
      x: { stacked: true, ticks: { font: { size: 9 } } },
      y: { stacked: true, beginAtZero: true },
    },
    onClick: (_evt: ChartEvent, elements: ActiveElement[]) => {
      if (!elements.length) return
      const el = elements[0]
      const frente = labels[el.index]
      const status = datasets[el.datasetIndex]?.label
      if (!frente || !status) return

      const filtered = chartRows.filter(r => {
        const f = String(r[COLUMN_MAP.frente] ?? '').trim()
        if (status === 'Não realizada') return f === frente && !r._efEntregueDate
        return f === frente && String(r[COLUMN_MAP.efStatus] ?? '').trim() === status
      })

      if (!filtered.length) return
      onDetailOpen(filtered, `EF com frente "${frente}" e status "${status}"`, `${chartId}_${frente}_${status}`)
    },
  }
}

export function EFCharts({ efConc, allRows, onDetailOpen }: EFChartsProps) {
  const finalizadas = useMemo(() => {
    const statusList = [...STATUS_ORDER]
    const rows = efConc.filter(r => statusList.includes(String(r[COLUMN_MAP.efStatus] ?? '').trim() as typeof STATUS_ORDER[number]))
    const { labels, frenteAgg, totalsPorFrente } = buildFrentesData(rows, statusList)
    const datasets = statusList.map(s => ({
      label: s,
      data: labels.map(f => frenteAgg.get(f)?.[s] || 0),
      backgroundColor: getStatusColor(s),
    }))
    return { labels, totalsPorFrente, datasets, rows, total: rows.length }
  }, [efConc])

  const pendentes = useMemo(() => {
    const rows = allRows.filter(r => String(r[COLUMN_MAP.frente] ?? '').trim() && !r._efEntregueDate)
    const statusSet = new Set<string>()
    rows.forEach(r => {
      statusSet.add(String(r[COLUMN_MAP.efStatus] ?? '').trim() || 'Sem status')
    })
    const statusList = [
      ...(STATUS_ORDER as readonly string[]).filter(s => statusSet.has(s)),
      ...[...statusSet].filter(s => !(STATUS_ORDER as readonly string[]).includes(s)),
    ]
    const { labels, frenteAgg, totalsPorFrente } = buildFrentesData(rows, statusList)
    const datasets = statusList.map(s => ({
      label: s,
      data: labels.map(f => frenteAgg.get(f)?.[s] || 0),
      backgroundColor: getStatusColor(s),
    }))
    return { labels, totalsPorFrente, datasets, rows, total: rows.length }
  }, [allRows])

  const finalizadasOptions = useMemo(
    () => buildChartOptions(finalizadas.labels, finalizadas.totalsPorFrente, finalizadas.datasets, finalizadas.rows, onDetailOpen, 'efFin'),
    [finalizadas, onDetailOpen],
  )

  const pendentesOptions = useMemo(
    () => buildChartOptions(pendentes.labels, pendentes.totalsPorFrente, pendentes.datasets, pendentes.rows, onDetailOpen, 'efPend'),
    [pendentes, onDetailOpen],
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 16 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">EFs Finalizadas por frente funcional</div>
            <div className="card-subtitle">EFs com EF - Entregue preenchida, agrupadas por status e frente</div>
          </div>
          <div className="card-total">
            <div className="card-total-number">{finalizadas.total}</div>
            <div className="card-total-label">{finalizadas.total === 1 ? 'item' : 'itens'}</div>
          </div>
        </div>
        <div className="canvas-wrapper">
          <Bar
            key={`fin-${finalizadas.labels.join(',')}`}
            data={{ labels: finalizadas.labels, datasets: finalizadas.datasets }}
            options={finalizadasOptions}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">EFs Pendentes por frente funcional</div>
            <div className="card-subtitle">EFs sem EF - Entregue preenchida (não realizadas), agrupadas por frente</div>
          </div>
          <div className="card-total">
            <div className="card-total-number">{pendentes.total}</div>
            <div className="card-total-label">{pendentes.total === 1 ? 'item' : 'itens'}</div>
          </div>
        </div>
        <div className="canvas-wrapper">
          <Bar
            key={`pend-${pendentes.labels.join(',')}`}
            data={{ labels: pendentes.labels, datasets: pendentes.datasets }}
            options={pendentesOptions}
          />
        </div>
      </div>
    </div>
  )
}
