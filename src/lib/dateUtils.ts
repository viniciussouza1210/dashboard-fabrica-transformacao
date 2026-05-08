export function toDateOnly(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function excelSerialToDate(n: number): Date | null {
  if (!n || isNaN(n) || n < 1) return null
  // 25569 = serial do dia 1970-01-01 no Excel (com o bug do ano bissexto de 1900)
  const date = new Date(Math.round((n - 25569) * 86400000))
  if (isNaN(date.getTime())) return null
  return date
}

export function parseDateAny(v: unknown): Date | null {
  if (v === null || v === undefined || v === '') return null
  if (v instanceof Date) return toDateOnly(v)
  if (typeof v === 'number' && !isNaN(v)) {
    const d = excelSerialToDate(v)
    return d ? toDateOnly(d) : null
  }
  const s = String(v).trim()
  if (!s) return null

  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.split('T')[0].split('-').map(Number)
    if (!y || !m || !d) return null
    return new Date(y, m - 1, d)
  }

  const parts = s.split('/')
  if (parts.length === 3) {
    const [d, m, y] = parts.map(p => parseInt(p, 10))
    if (!d || !m || !y) return null
    return new Date(y, m - 1, d)
  }

  return null
}

export function formatDateBR(date: Date | null | undefined): string {
  if (!date) return ''
  return date.toLocaleDateString('pt-BR')
}
