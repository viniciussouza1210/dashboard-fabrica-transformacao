export function parseNumber(v: unknown): number | null {
  if (v === null || v === undefined) return null
  if (typeof v === 'number') return v
  const s = String(v).trim()
  if (!s) return null
  const cleaned = s.replace(/\./g, '').replace(',', '.')
  const n = Number(cleaned)
  return isNaN(n) ? null : n
}

export function formatNumberBR(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || isNaN(value)) return '0'
  return Number(value).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatPercent(part: number, total: number): string {
  if (!total || total === 0) return '0,0%'
  const v = (part / total) * 100
  return v.toFixed(1).replace('.', ',') + '%'
}
