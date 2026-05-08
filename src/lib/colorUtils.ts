export function getHeatColor(value: number, maxValue: number): string {
  if (!maxValue || maxValue <= 0) return '#cccccc'

  let ratio = value / maxValue
  ratio = Math.max(0, Math.min(1, ratio))

  const green = { r: 46, g: 204, b: 113 }
  const yellow = { r: 241, g: 196, b: 15 }
  const red = { r: 231, g: 76, b: 60 }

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
  if (status === 'Atrasado') return '#bb0000'
  if (status === 'No prazo') return '#f0ab00'
  if (status === 'Antecipado') return '#107e3e'
  if (status === 'Não realizada') return '#9e9e9e'
  return '#cccccc'
}
