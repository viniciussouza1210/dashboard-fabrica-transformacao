import { STATUS_ORDER } from '../../lib/columnMap'
import { formatPercent } from '../../lib/numberUtils'

interface MetricsListProps<T> {
  countsMap: Map<string, T[]>
  total: number
  onItemClick?: (status: string, rows: T[]) => void
  labelPrefix?: string
}

function getStatusDotClass(status: string): string {
  if (status === 'Pendentes') return 'status-dot-atrasado'
  if (status === 'Concluídas') return 'status-dot-antecipado'
  if (['Atrasado', 'NOK', 'Bloqueado'].includes(status)) return 'status-dot-atrasado'
  if (['Antecipado', 'OK'].includes(status)) return 'status-dot-antecipado'
  if (['Pendente', 'No prazo', 'Em andamento'].includes(status)) return 'status-dot-noprazo'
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
      {entries.map(([status, rows]) => (
        <li
          key={status}
          className="metric-item"
          data-status={status}
          onClick={() => onItemClick?.(status, rows)}
        >
          <span className="label">
            <span className={`status-dot ${getStatusDotClass(status)}`} />
            {labelPrefix}{status}
          </span>
          <span className="value">
            <span className="pill">
              {rows.length} • {formatPercent(rows.length, total)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
