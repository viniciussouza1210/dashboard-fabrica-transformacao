import type { ReactNode } from 'react'

interface SectionTitleProps {
  children: ReactNode
  badge?: string
  subtitle?: string
}

export function SectionTitle({ children, badge, subtitle }: SectionTitleProps) {
  return (
    <>
      <div className="section-title">
        {children}
        {badge && <span className="badge">{badge}</span>}
      </div>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </>
  )
}
