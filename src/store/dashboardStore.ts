import { create } from 'zustand'
import * as XLSX from 'xlsx'
import type { Row, CalmRow } from '../types'
import {
  COLUMN_MAP,
  DETAIL_HEADERS_BASE,
  normalizeHeader,
  isEfIdHeader,
  isDevIdHeader,
  isDevCalmHeader,
} from '../lib/columnMap'
import { parseDateAny, formatDateBR } from '../lib/dateUtils'
import { parseNumber } from '../lib/numberUtils'

interface DashboardState {
  allRows: Row[]
  headers: string[]
  detailHeaders: string[]
  currentFrente: string
  calmRows: CalmRow[]
  calmBaseUrl: string
  usuariosCalm: string[]
  fileName: string
  loadStatus: 'idle' | 'loading' | 'loaded' | 'error'
  loadMessage: string
}

interface DashboardActions {
  setCurrentFrente: (frente: string) => void
  loadFile: (file: File) => Promise<void>
  loadFromUrl: (url: string) => Promise<void>
}

type DashboardStore = DashboardState & DashboardActions

type WorkbookResult = Omit<DashboardState, 'currentFrente' | 'loadStatus' | 'loadMessage'>

function processWorkbook(workbook: XLSX.WorkBook, labelText: string): WorkbookResult {
  const sheet = workbook.Sheets['Principal']
  if (!sheet) throw new Error('A aba "Principal" não foi encontrada na planilha.')

  const paramSheet =
    workbook.Sheets['Parâmetros'] ||
    workbook.Sheets['Parametros'] ||
    workbook.Sheets['Parâmetros '] ||
    workbook.Sheets['Parametros ']

  let calmBaseUrl = ''
  let usuariosCalm: string[] = []

  if (paramSheet) {
    const b2 = paramSheet['B2'] as XLSX.CellObject | undefined
    if (b2) calmBaseUrl = String(b2.v ?? b2.w ?? '').trim()

    const paramAoA = XLSX.utils.sheet_to_json(paramSheet, { header: 1, defval: '' }) as unknown[][]
    let usuariosCol = -1
    let headerRow = -1

    outer: for (let r = 0; r < paramAoA.length; r++) {
      const row = paramAoA[r] as unknown[]
      for (let c = 0; c < row.length; c++) {
        const val = String(row[c] ?? '')
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
        if (val === 'usuarios calm') {
          usuariosCol = c
          headerRow = r
          break outer
        }
      }
    }

    if (usuariosCol === -1) { usuariosCol = 2; headerRow = 0 }

    const users: string[] = []
    for (let r = headerRow + 1; r < paramAoA.length; r++) {
      const val = String(((paramAoA[r] as unknown[])[usuariosCol]) ?? '').trim()
      if (val) users.push(val)
    }
    usuariosCalm = [...new Set(users)]
  }

  const linkMap: Record<string, string> = {}
  Object.keys(sheet).forEach(addr => {
    if (addr[0] === '!') return
    const cell = sheet[addr] as (XLSX.CellObject & { l?: { Target: string } }) | undefined
    if (cell?.l?.Target) linkMap[addr] = cell.l.Target
  })

  const rowsAoA = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: true,
    rawNumbers: true,
  }) as unknown[][]

  if (!rowsAoA || rowsAoA.length < 2) throw new Error('A aba Principal está vazia.')

  const headers = (rowsAoA[0] as unknown[]).map(h => String(h ?? ''))
  const dataRows = rowsAoA.slice(1)

  const headerByNorm = new Map(headers.map(h => [normalizeHeader(h), h]))
  const detailHeaders = DETAIL_HEADERS_BASE
    .map(h => headerByNorm.get(normalizeHeader(h)))
    .filter((h): h is string => Boolean(h))

  const allRows: Row[] = (dataRows as unknown[][]).map((rowArr, rIdx) => {
    const obj: Record<string, unknown> = {}
    const linksByHeader: Record<string, string> = {}

    headers.forEach((h, cIdx) => {
      obj[h] = rowArr[cIdx]
      const addr = XLSX.utils.encode_cell({ r: rIdx + 1, c: cIdx })
      if (linkMap[addr]) linksByHeader[h] = linkMap[addr]
    })

    if (calmBaseUrl) {
      headers.forEach(h => {
        if ((isEfIdHeader(h) || isDevIdHeader(h) || isDevCalmHeader(h)) && obj[h]) {
          if (!linksByHeader[h]) linksByHeader[h] = calmBaseUrl + String(obj[h]).trim()
        }
      })
    }

    obj._links = linksByHeader
    obj._efPlanejadaDate = parseDateAny(obj[COLUMN_MAP.efPlanejada])
    obj._efEntregueDate = parseDateAny(obj[COLUMN_MAP.efEntregue])
    obj._devPlanejadoDate = parseDateAny(obj[COLUMN_MAP.devPlanejado])
    obj._devEntregueDate = parseDateAny(obj[COLUMN_MAP.devEntregue])
    obj._devFabricaDate = parseDateAny(obj['DEV - Fábrica'])
    obj._esforcoCalmNum = parseNumber(obj[COLUMN_MAP.esforcoCalm])
    obj._horasPlanejadasNum = parseNumber(obj[COLUMN_MAP.horasPlanejadas])

    return obj as Row
  }).filter(r => {
    const st = String(r[COLUMN_MAP.statusGeral] ?? '').trim().toLowerCase()
    return st !== 'não relevante' && st !== 'nao relevante'
  })

  const calmSheet = workbook.Sheets['CALM']
  const calmRows: CalmRow[] = []

  if (calmSheet) {
    const calmAoA = XLSX.utils.sheet_to_json(calmSheet, { header: 1, defval: '' }) as unknown[][]
    if (calmAoA.length > 1) {
      const calmHeaders = (calmAoA[0] as unknown[]).map(h => String(h ?? '').trim())
      const idxTipo = calmHeaders.indexOf('Tipo')
      const idxStatus = calmHeaders.indexOf('Status')
      const idxResp = calmHeaders.includes('Responsável.1')
        ? calmHeaders.indexOf('Responsável.1')
        : calmHeaders.indexOf('Responsável')

      calmAoA.slice(1).forEach(rawRow => {
        const row = rawRow as unknown[]
        const tipo = String(row[idxTipo] ?? '').trim()
        if (tipo !== 'Defeito') return

        const obj: Record<string, unknown> = {}
        calmHeaders.forEach((h, i) => { obj[h] = row[i] })
        obj._responsavel = String(row[idxResp] ?? '').trim()
        obj._status = String(row[idxStatus] ?? '').trim()

        ;['Início', 'Conclusão planejada', 'Data de conclusão real', 'Criado em', 'Modificado em'].forEach(col => {
          if (obj[col] !== undefined && obj[col] !== '') {
            const d = parseDateAny(obj[col])
            obj[col] = d ? formatDateBR(d) : String(obj[col] ?? '')
          }
        })

        calmRows.push(obj as CalmRow)
      })
    }
  }

  return { allRows, headers, detailHeaders, calmRows, calmBaseUrl, usuariosCalm, fileName: labelText }
}

export const useDashboardStore = create<DashboardStore>()((set) => ({
  allRows: [],
  headers: [],
  detailHeaders: [],
  currentFrente: '',
  calmRows: [],
  calmBaseUrl: '',
  usuariosCalm: [],
  fileName: '',
  loadStatus: 'idle',
  loadMessage: 'Tentando carregar a planilha do diretório...',

  setCurrentFrente: (frente) => set({ currentFrente: frente }),

  loadFile: async (file) => {
    set({ loadStatus: 'loading', loadMessage: 'Carregando…' })
    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data, { type: 'array' })
      const result = processWorkbook(workbook, file.name)
      set({ ...result, currentFrente: '', loadStatus: 'loaded', loadMessage: 'Planilha carregada com sucesso.' })
    } catch (e) {
      set({ loadStatus: 'error', loadMessage: `Erro ao ler o arquivo: ${(e as Error).message}` })
    }
  },

  loadFromUrl: async (url) => {
    set({ loadStatus: 'loading', loadMessage: 'Carregando planilha do diretório…' })
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status} – Não foi possível baixar o arquivo.`)
      const arrayBuf = await res.arrayBuffer()
      const workbook = XLSX.read(arrayBuf)
      const result = processWorkbook(workbook, url)
      set({ ...result, currentFrente: '', loadStatus: 'loaded', loadMessage: 'Planilha carregada do diretório com sucesso.' })
    } catch (e) {
      set({
        loadStatus: 'error',
        loadMessage: `Erro carregando do diretório. Utilize 'Carregar planilha' para escolher o arquivo local. Detalhe: ${(e as Error).message}`,
      })
    }
  },
}))
