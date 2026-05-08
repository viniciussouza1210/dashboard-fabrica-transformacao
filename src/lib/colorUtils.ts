export function getHeatColor(value: number, maxValue: number): string {
  if (!maxValue || maxValue <= 0) return '#94a3b8'
  let ratio = Math.max(0, Math.min(1, value / maxValue))

  const green  = { r: 16,  g: 185, b: 129 }
  const yellow = { r: 245, g: 158, b: 11  }
  const red    = { r: 239, g: 68,  b: 68  }

  let r: number, g: number, b: number

  if (ratio <= 0.5) {
    const t = ratio / 0.5
    r = green.r + (yellow.r - green.r) * t
    g = green.g + (yellow.g - green.g) * t
    b = green.b + (yellow.b - green.b) * t
  } else {
    const t = (ratio - 0.5) / 0.5
    r = yellow.r + (red.r - yellow.r) * t
    g = yellow.g + (red.g - yellow.g) * t
    b = yellow.b + (red.b - yellow.b) * t
  }

  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
}

export function getStatusColor(status: string): string {
  if (status === 'Atrasado')      return '#ef4444'
  if (status === 'No prazo')      return '#f59e0b'
  if (status === 'Antecipado')    return '#10b981'
  if (status === 'Não realizada') return '#94a3b8'
  return '#6366f1'
}
