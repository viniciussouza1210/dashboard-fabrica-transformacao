export interface Row {
  [key: string]: unknown
  _efPlanejadaDate: Date | null
  _efEntregueDate: Date | null
  _devPlanejadoDate: Date | null
  _devEntregueDate: Date | null
  _devFabricaDate: Date | null
  _esforcoCalmNum: number | null
  _horasPlanejadasNum: number | null
  _links: Record<string, string>
}

export interface CalmRow {
  [key: string]: unknown
  _responsavel: string
  _status: string
}

export interface DetailState {
  rows: Row[]
  description: string
  key: string
}

export interface CalmDetailState {
  rows: CalmRow[]
  description: string
  key: string
}

export interface RecursoItem {
  nome: string
  horas: number
  linhas: Row[]
  qtd: number
  dataMaxDevFabrica: string
  durDias: number
}
