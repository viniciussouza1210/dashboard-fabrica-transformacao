import { STATUS_ORDER } from '../../lib/columnMap'
import { formatPercent } from '../../lib/numberUtils'

interface MetricsListProps<T> {
  countsMap: Map<string, T[]>
  total: number
  onItemClick?: (status: string, rows: T[]) => void
  labelPrefix?: string
}

function getBarClass(status: string): string {
  if (['Atrasado', 'NOK', 'Pendentes', 'Bloqueado'].includes(status)) return 'bar-danger'
  if (['Antecipado', 'OK', 'Concluídas'].includes(status))             return 'bar-success'
  if (['No prazo', 'Pendente', 'Em andamento'].includes(status))        return 'bar-warning'
  return 'bar-default'
}

function getDotClass(status: string): string {
  if (['Atrasado', 'NOK', 'Pendentes', 'Bloqueado'].includes(status)) return 'status-dot-atrasado'
  if (['Antecipado', 'OK', 'Concluídas'].includes(status))             return 'status-dot-antecipado'
  return 'status-dot-noprazo'
}

export function MetricsList<T>({ countsMap, total, onItemClick, labelPrefix = '' }: MetricsListProps<T>) {
  const entries = [...countsMap.entries()].filter(([, rows]) => rows.length > 0)

  entries.sort((a, b) => {
    const diff = b[1].length - a[1].length
    if (diff !== 0) return diff
    const ia = (STATUS_ORDER as readonly string[]).indexOf(a[0])
    const ib = (STATUS_ORDER as readonly string[]).indexOf(b[0])
    if (ia === -1 && ib === -1) return a[0].localeCompare(b[0])
    if (ia === -1) return 1
    if (ib === -1) return -1
    return ia - ib
  })

  return (
    <ul className="metrics-list">
      {entries.map(([status, rows]) => {
        const pct = total > 0 ? (rows.length / total) * 100 : 0
        return (
          <li
            key={status}
            className="metric-item"
            onClick={() => onItemClick?.(status, rows)}
          >
            <div className="metric-item-row">
              <span className="label">
                <span className={`status-dot ${getDotClass(status)}`} />
                {labelPrefix}{status}
              </span>
              <div className="metric-item-right">
                <span className="metric-item-count">{rows.length}</span>
                <span className="metric-item-pct">{formatPercent(rows.length, total)}</span>
              </div>
            </div>
            <div className="metric-bar-track">
              <div
                className={`metric-bar-fill ${getBarClass(status)}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
