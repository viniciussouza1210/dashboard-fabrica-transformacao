export function groupBy<T>(rows: T[], keyAccessor: (row: T) => string | undefined | null): Map<string, T[]> {
  const map = new Map<string, T[]>()
  rows.forEach(row => {
    const key = keyAccessor(row) ?? ''
    const k = key === '' ? 'Sem status' : key
    if (!map.has(k)) map.set(k, [])
    map.get(k)!.push(row)
  })
  return map
}
