export const COLUMN_MAP = {
  frente: 'Frente',
  efPlanejada: 'EF - Planejada',
  efEntregue: 'EF - Entregue',
  efStatus: 'EF - Status',
  efAprovacao: 'EF - Aprovação',
  devPlanejado: 'DEV - Planejado',
  devEntregue: 'DEV - Entregue',
  fabricaResponsavel: 'Fábrica - Responsável',
  statusGeral: 'Status',
  devStatus: 'DEV - Status',
  horasPlanejadas: 'Horas - Planejadas',
  esforcoCalm: 'Esforço CALM',
} as const

export const STATUS_ORDER = ['Atrasado', 'No prazo', 'Antecipado'] as const

export const DEFAULT_XLSX_URL = 'Fabrica_-_Base.xlsx'

export const DETAIL_HEADERS_BASE = [
  'ID Funcionalidade',
  'Funcionalidade',
  'Frente',
  'EF - ID',
  'EF - Planejada',
  'EF - Entregue',
  'EF - Aprovação',
  'EF - Comentário',
  'EF - Responsável',
  'EF - Status',
  'DEV - CALM',
  'DEV - Planejado',
  'DEV - Fábrica',
  'DEV - Entregue',
  'Previstas da semana',
  'Entregues na semana',
  'Fábrica - Responsável',
  'Status',
  'DEV - Status',
  'Esforço CALM',
]

export const DATE_HEADERS = new Set([
  'EF - Planejada',
  'EF - Entregue',
  'DEV - Planejado',
  'DEV - Entregue',
  'DEV - Fábrica',
])

export function isDateColumn(h: string): boolean {
  return DATE_HEADERS.has(h)
}

export function isEfIdHeader(h: string): boolean {
  return /EF\s*-\s*ID/i.test(h)
}

export function isDevIdHeader(h: string): boolean {
  return /DEV\s*-\s*ID/i.test(h)
}

export function isDevCalmHeader(h: string): boolean {
  return /DEV\s*-\s*CALM/i.test(h)
}

export function normalizeHeader(h: string): string {
  return String(h || '').trim().toLowerCase()
}
