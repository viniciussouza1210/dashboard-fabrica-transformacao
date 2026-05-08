import type { ReactNode } from 'react'

interface MetricCardProps {
  title: string
  subtitle: ReactNode
  bigNumber: ReactNode
  bigLabel: string
  children?: ReactNode
  totalsText?: string
  onTotalsClick?: () => void
  alert?: boolean
  bigNumberColor?: string
  icon?: string
  iconColor?: 'blue' | 'green' | 'red' | 'amber' | 'purple'
}

export function MetricCard({
  title,
  subtitle,
  bigNumber,
  bigLabel,
  children,
  totalsText,
  onTotalsClick,
  alert,
  bigNumberColor,
  icon,
  iconColor = 'blue',
}: MetricCardProps) {
  return (
    <div className={`card${alert ? ' card-alert' : ''}`}>
      {icon && (
        <div className="card-icon-row">
          <div className={`card-icon card-icon-${iconColor}`}>{icon}</div>
        </div>
      )}
      <div className="card-header">
        <div>
          <div className="card-title">{title}</div>
          <div className="card-subtitle">{subtitle}</div>
        </div>
        <div className="card-total">
          <div
            className="card-total-number"
            style={bigNumberColor ? { color: bigNumberColor } : undefined}
          >
            {bigNumber}
          </div>
          <div className="card-total-label">{bigLabel}</div>
        </div>
      </div>
      {children}
      {totalsText !== undefined && (
        <div
          className="totals"
          style={{ cursor: onTotalsClick ? 'pointer' : 'default' }}
          onClick={onTotalsClick}
        >
          {totalsText}
        </div>
      )}
    </div>
  )
}
