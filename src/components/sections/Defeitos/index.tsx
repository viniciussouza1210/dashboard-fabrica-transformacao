import { useState, useMemo, useCallback, useEffect } from 'react'
import { Bar } from 'react-chartjs-2'
import type { ChartOptions, ActiveElement, ChartEvent } from 'chart.js'
import type { Context } from 'chartjs-plugin-datalabels'
import { getHeatColor } from '../../../lib/colorUtils'
import { formatPercent, formatNumberBR } from '../../../lib/numberUtils'
import { SectionTitle } from '../../shared/SectionTitle'
import { DetailPanel } from '../../shared/DetailPanel'
import type { CalmRow, CalmDetailState } from '../../../types'

interface Props {
  calmRows: CalmRow[]
}

const DEFEITOS_DATA_KEYS = [
  'Título', 'Tipo', 'Status', 'Responsável.1', 'Escopo', 'Timebox',
  'Início', 'Conclusão planejada', 'Data de conclusão real', 'Prioridade',
]
const DEFEITOS_DISPLAY_HEADERS = [
  'Título', 'Tipo', 'Status', 'Responsável', 'Escopo', 'Timebox',
  'Início', 'Conclusão planejada', 'Data de conclusão real', 'Prioridade',
]

function extractTags(tagCell: unknown): string[] {
  if (!tagCell) return ['Sem tag']
  return String(tagCell).split(/\n/).map(t => {
    const m = t.trim().match(/^\d+\.\s*Defeito:\s*(.+)$/i)
    return m ? m[1].trim() : t.trim()
  }).filter(Boolean)
}

function groupByTag(rows: CalmRow[]): Map<string, CalmRow[]> {
  const map = new Map<string, CalmRow[]>()
  rows.forEach(d => {
    const tag = extractTags(d['Tags'])[0] || 'Sem tag'
    if (!map.has(tag)) map.set(tag, [])
    map.get(tag)!.push(d)
  })
  return map
}

function normalizeDefeitoRow(row: CalmRow): Record<string, unknown> {
  const result = { ...row } as Record<string, unknown>
  result['Responsável'] = result['Responsável.1'] ?? result['Responsável'] ?? ''
  return result
}

interface TagMetricsProps {
  rows: CalmRow[]
  total: number
  colorClass: 'good' | 'bad'
  onTagClick: (rows: CalmRow[], description: string, key: string) => void
  baseKey: string
  baseLabel: string
}

function TagMetrics({ rows, total, colorClass, onTagClick, baseKey, baseLabel }: TagMetricsProps) {
  const tagMap = useMemo(() => groupByTag(rows), [rows])
  const entries = useMemo(() =>
    [...tagMap.entries()].sort((a, b) => b[1].length - a[1].length),
    [tagMap],
  )

  return (
    <ul className="metrics-list">
      {entries.map(([tag, items]) => (
        <li
          key={tag}
          className="metric-item"
          data-status={colorClass === 'good' ? 'Antecipado' : 'Atrasado'}
          onClick={() => onTagClick(items, `${baseLabel} • Tag "${tag}"`, `${baseKey}_${tag}`)}
        >
          <span className="label">
            <span className={`status-dot ${colorClass === 'good' ? 'status-dot-antecipado' : 'status-dot-atrasado'}`} />
            {tag}
          </span>
          <span className="value">
            <span className="pill" style={{ color: colorClass === 'good' ? 'var(--sap-good)' : 'var(--sap-bad)' }}>
              {items.length} • {formatPercent(items.length, total)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function Defeitos({ calmRows }: Props) {
  const [detail, setDetail] = useState<CalmDetailState | null>(null)

  useEffect(() => { setDetail(null) }, [calmRows])

  const fechados = useMemo(() => calmRows.filter(d => {
    const st = d._status.toLowerCase()
    return st === 'concluído' || st === 'concluido'
  }), [calmRows])

  const abertos = useMemo(() => calmRows.filter(d => {
    const st = d._status.toLowerCase()
    return st !== 'concluído' && st !== 'concluido'
  }), [calmRows])

  const showDetail = useCallback((rows: CalmRow[], description: string, key: string) => {
    setDetail(prev => prev?.key === key ? null : { rows, description, key })
  }, [])

  const porDev = useMemo(() => {
    const map = new Map<string, CalmRow[]>()
    abertos.forEach(d => {
      const nome = d._responsavel || 'Sem responsável'
      if (!map.has(nome)) map.set(nome, [])
      map.get(nome)!.push(d)
    })
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length)
  }, [abertos])

  const devLabels = useMemo(() => porDev.map(e => e[0]), [porDev])
  const devValues = useMemo(() => porDev.map(e => e[1].length), [porDev])
  const devRows = useMemo(() => porDev.map(e => e[1]), [porDev])

  const chartColors = useMemo(() => {
    const maxVal = Math.max(...devValues, 1)
    return devValues.map(v => getHeatColor(v, maxVal))
  }, [devValues])

  const chartOptions = useMemo((): ChartOptions<'bar'> => ({
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: ctx => `${ctx.parsed.x} defeito(s) em aberto` } },
      datalabels: {
        anchor: 'center',
        align: 'center',
        color: '#ffffff',
        clamp: true,
        font: { size: 9, weight: 600 },
        formatter: (val: number, _ctx: Context) => val || '',
      },
    },
    scales: {
      x: { beginAtZero: true, ticks: { stepSize: 1 } },
      y: { ticks: { font: { size: 9 } } },
    },
    onClick: (_evt: ChartEvent, elements: ActiveElement[]) => {
      if (!elements.length) return
      const idx = elements[0].index
      const nome = devLabels[idx]
      const rows = devRows[idx]
      if (!rows?.length) return
      const key = `defeitos_dev_${nome}`
      setDetail(prev => prev?.key === key ? null :
        { rows, description: `Defeitos em Aberto • Desenvolvedor "${nome}"`, key })
    },
  }), [devLabels, devRows])

  const formatCell = useCallback((row: Record<string, unknown>, h: string): string => {
    return String(row[h] ?? '')
  }, [])

  const headerLabel = useCallback((h: string) => {
    const idx = DEFEITOS_DISPLAY_HEADERS.indexOf(h)
    return idx !== -1 ? DEFEITOS_DISPLAY_HEADERS[idx] : h
  }, [])

  return (
    <>
      <SectionTitle
        badge="CALM • Tipo = Defeito"
        subtitle="Acompanhamento dos defeitos registrados no CALM, com visão de fechados, em aberto e distribuição por desenvolvedor responsável."
      >
        Defeitos
      </SectionTitle>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Defeitos Fechados</div>
              <div className="card-subtitle">Status = Concluído • classificação por tag</div>
            </div>
            <div className="card-total">
              <div
                className="card-total-number"
                style={{ color: 'var(--sap-good)', cursor: 'pointer', textDecoration: 'underline' }}
                onClick={() => showDetail(fechados, 'Defeitos Fechados (Concluído)', 'defeitos_fechados_all')}
              >
                {fechados.length}
              </div>
              <div className="card-total-label">defeitos fechados</div>
            </div>
          </div>
          <TagMetrics
            rows={fechados}
            total={fechados.length}
            colorClass="good"
            onTagClick={showDetail}
            baseKey="defeitos_fechados"
            baseLabel="Defeitos Fechados"
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Defeitos em Aberto</div>
              <div className="card-subtitle">Status ≠ Concluído • classificação por tag</div>
            </div>
            <div className="card-total">
              <div
                className="card-total-number"
                style={{ color: 'var(--sap-bad)', cursor: 'pointer', textDecoration: 'underline' }}
                onClick={() => showDetail(abertos, 'Todos os Defeitos em Aberto', 'defeitos_abertos_all')}
              >
                {abertos.length}
              </div>
              <div className="card-total-label">defeitos em aberto</div>
            </div>
          </div>
          <TagMetrics
            rows={abertos}
            total={abertos.length}
            colorClass="bad"
            onTagClick={showDetail}
            baseKey="defeitos_abertos"
            baseLabel="Defeitos em Aberto"
          />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Defeitos em Aberto por Desenvolvedor</div>
            <div className="card-subtitle">Apenas defeitos com Status ≠ Concluído, por responsável</div>
          </div>
          <div className="card-total">
            <div className="card-total-number">{abertos.length}</div>
            <div className="card-total-label">total de defeitos</div>
          </div>
        </div>
        <div className="canvas-wrapper" style={{ height: 300 }}>
          <Bar
            key={devLabels.join(',')}
            data={{
              labels: devLabels,
              datasets: [{
                label: 'Defeitos em aberto',
                data: devValues,
                backgroundColor: chartColors,
                borderColor: chartColors,
                borderWidth: 1,
              }],
            }}
            options={chartOptions}
          />
        </div>
      </div>

      {detail && (
        <DetailPanel
          rows={detail.rows.map(normalizeDefeitoRow)}
          description={detail.description}
          headers={DEFEITOS_DISPLAY_HEADERS}
          headerLabel={headerLabel}
          formatCell={formatCell}
        />
      )}
    </>
  )
}

// Silence unused import warning
void formatNumberBR
