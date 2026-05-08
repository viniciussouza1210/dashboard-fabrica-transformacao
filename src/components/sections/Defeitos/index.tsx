import { useState, useMemo, useCallback, useEffect } from 'react'
import { Bar } from 'react-chartjs-2'
import type { ChartOptions, ActiveElement, ChartEvent } from 'chart.js'
import type { Context } from 'chartjs-plugin-datalabels'
import { getHeatColor } from '../../../lib/colorUtils'
import { formatPercent } from '../../../lib/numberUtils'
import { SectionTitle } from '../../shared/SectionTitle'
import { Modal } from '../../shared/Modal'
import type { CalmRow, CalmDetailState } from '../../../types'

interface Props {
  calmRows: CalmRow[]
}

const DEFEITOS_HEADERS = [
  'Título', 'Tipo', 'Status', 'Responsável.1', 'Escopo', 'Timebox',
  'Início', 'Conclusão planejada', 'Data de conclusão real', 'Prioridade',
]
const DEFEITOS_LABELS = [
  'Título', 'Tipo', 'Status', 'Responsável', 'Escopo', 'Timebox',
  'Início', 'Conclusão planejada', 'Conclusão real', 'Prioridade',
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

  const barColor = colorClass === 'good' ? 'var(--success)' : 'var(--danger)'
  const dotClass = colorClass === 'good' ? 'status-dot-antecipado' : 'status-dot-atrasado'

  return (
    <ul className="metrics-list">
      {entries.map(([tag, items]) => {
        const pct = total > 0 ? (items.length / total) * 100 : 0
        return (
          <li
            key={tag}
            className="metric-item"
            onClick={() => onTagClick(items, `${baseLabel} · Tag "${tag}"`, `${baseKey}_${tag}`)}
          >
            <div className="metric-item-row">
              <span className="label">
                <span className={`status-dot ${dotClass}`} />
                {tag}
              </span>
              <div className="metric-item-right">
                <span className="metric-item-count">{items.length}</span>
                <span className="metric-item-pct">{formatPercent(items.length, total)}</span>
              </div>
            </div>
            <div className="metric-bar-track">
              <div
                className="metric-bar-fill"
                style={{ width: `${pct}%`, background: barColor }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function Defeitos({ calmRows }: Props) {
  const [modal, setModal] = useState<CalmDetailState | null>(null)

  useEffect(() => { setModal(null) }, [calmRows])

  const fechados = useMemo(() => calmRows.filter(d => {
    const st = d._status.toLowerCase()
    return st === 'concluído' || st === 'concluido'
  }), [calmRows])

  const abertos = useMemo(() => calmRows.filter(d => {
    const st = d._status.toLowerCase()
    return st !== 'concluído' && st !== 'concluido'
  }), [calmRows])

  const openModal = useCallback((rows: CalmRow[], description: string, key: string) => {
    setModal(prev => prev?.key === key ? null : { rows, description, key })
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
  const devRows   = useMemo(() => porDev.map(e => e[1]), [porDev])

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
      tooltip: {
        callbacks: { label: ctx => ` ${ctx.parsed.x} defeito(s) em aberto` },
      },
      datalabels: {
        anchor: 'center',
        align: 'center',
        color: '#ffffff',
        clamp: true,
        font: { size: 10, weight: 600 },
        formatter: (val: number, _ctx: Context) => val || '',
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { stepSize: 1 },
        grid: { color: '#f1f5f9' } as never,
        border: { display: false } as never,
      },
      y: {
        grid: { display: false } as never,
        border: { display: false } as never,
        ticks: { font: { size: 10 } },
      },
    },
    datasets: { bar: { borderRadius: 6, borderWidth: 0 } as never },
    onClick: (_evt: ChartEvent, elements: ActiveElement[]) => {
      if (!elements.length) return
      const idx  = elements[0].index
      const nome = devLabels[idx]
      const rows = devRows[idx]
      if (!rows?.length) return
      openModal(rows, `Defeitos em Aberto · Dev "${nome}"`, `defeitos_dev_${nome}`)
    },
  }), [devLabels, devRows, openModal])

  const modalRows    = modal ? modal.rows.map(normalizeDefeitoRow) : []
  const headerLabel  = (h: string) => {
    const idx = DEFEITOS_HEADERS.indexOf(h)
    return idx !== -1 ? DEFEITOS_LABELS[idx] : h
  }

  return (
    <>
      <SectionTitle
        badge="CALM · Tipo = Defeito"
        subtitle="Acompanhamento dos defeitos registrados no CALM, com visão de fechados, em aberto e distribuição por desenvolvedor."
      >
        Defeitos
      </SectionTitle>

      <div className="grid-2" style={{ marginBottom: 14 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Defeitos Fechados</div>
              <div className="card-subtitle">Status = Concluído · classificação por tag</div>
            </div>
            <div className="card-total">
              <div
                className="card-total-number"
                style={{ color: 'var(--success)', cursor: 'pointer' }}
                onClick={() => openModal(fechados, 'Defeitos Fechados (Concluído)', 'defeitos_fechados_all')}
              >
                {fechados.length}
              </div>
              <div className="card-total-label">fechados</div>
            </div>
          </div>
          <TagMetrics
            rows={fechados} total={fechados.length} colorClass="good"
            onTagClick={openModal} baseKey="defeitos_fechados" baseLabel="Defeitos Fechados"
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Defeitos em Aberto</div>
              <div className="card-subtitle">Status ≠ Concluído · classificação por tag</div>
            </div>
            <div className="card-total">
              <div
                className="card-total-number"
                style={{ color: 'var(--danger)', cursor: 'pointer' }}
                onClick={() => openModal(abertos, 'Todos os Defeitos em Aberto', 'defeitos_abertos_all')}
              >
                {abertos.length}
              </div>
              <div className="card-total-label">em aberto</div>
            </div>
          </div>
          <TagMetrics
            rows={abertos} total={abertos.length} colorClass="bad"
            onTagClick={openModal} baseKey="defeitos_abertos" baseLabel="Defeitos em Aberto"
          />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Defeitos em Aberto por Desenvolvedor</div>
            <div className="card-subtitle">Status ≠ Concluído, por responsável · clique na barra para detalhar</div>
          </div>
          <div className="card-total">
            <div className="card-total-number">{abertos.length}</div>
            <div className="card-total-label">total</div>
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
                borderWidth: 0,
              }],
            }}
            options={chartOptions}
          />
        </div>
      </div>

      {modal && (
        <Modal
          title={modal.description}
          subtitle={`${modal.rows.length} defeito(s)`}
          badge="CALM"
          onClose={() => setModal(null)}
        >
          <table>
            <thead>
              <tr>
                {DEFEITOS_HEADERS.map(h => (
                  <th key={h}>{headerLabel(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modalRows.map((row, i) => (
                <tr key={i}>
                  {DEFEITOS_HEADERS.map(h => (
                    <td key={h}>{String(row[h] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}
    </>
  )
}
