import { useState, useMemo, useCallback, useEffect } from 'react'
import { Bar } from 'react-chartjs-2'
import type { ChartOptions, ActiveElement, ChartEvent } from 'chart.js'
import type { Context } from 'chartjs-plugin-datalabels'
import { useDashboardStore } from '../../../store/dashboardStore'
import { COLUMN_MAP } from '../../../lib/columnMap'
import { toDateOnly, formatDateBR, parseDateAny } from '../../../lib/dateUtils'
import { formatNumberBR } from '../../../lib/numberUtils'
import { groupBy } from '../../../lib/groupBy'
import { getHeatColor } from '../../../lib/colorUtils'
import { isDateColumn } from '../../../lib/columnMap'
import { SectionTitle } from '../../shared/SectionTitle'
import { DetailPanel } from '../../shared/DetailPanel'
import type { Row, RecursoItem, DetailState } from '../../../types'

interface Props {
  rows: Row[]
}

export function Recursos({ rows }: Props) {
  const detailHeaders = useDashboardStore(s => s.detailHeaders)
  const usuariosCalm = useDashboardStore(s => s.usuariosCalm)
  const [detail, setDetail] = useState<DetailState | null>(null)

  const hoje = useMemo(() => toDateOnly(new Date()), [])

  useEffect(() => { setDetail(null) }, [rows])

  const recursosAgg = useMemo((): RecursoItem[] => {
    const recursosRows = rows.filter(r => {
      const st = String(r[COLUMN_MAP.statusGeral] ?? '').trim().toLowerCase()
      const efEnt = r._efEntregueDate
      const aprov = String(r[COLUMN_MAP.efAprovacao] ?? '').trim().toLowerCase()
      return st !== 'concluído' && st !== 'concluido' && efEnt && aprov === 'ok'
    })

    const recursosMap = groupBy(recursosRows, r =>
      String(r[COLUMN_MAP.fabricaResponsavel] ?? 'Não informado').trim() || 'Não informado',
    )

    const agg: RecursoItem[] = []

    recursosMap.forEach((linhas, nome) => {
      const horas = linhas.reduce((acc, r) => acc + (r._esforcoCalmNum || 0), 0)

      let maxDevFabrica: Date | null = null
      linhas.forEach(r => {
        const d = r._devFabricaDate
        if (d && (!maxDevFabrica || d > maxDevFabrica)) maxDevFabrica = d
      })

      const dataMaxDevFabrica = maxDevFabrica ? formatDateBR(maxDevFabrica) : ''
      let durDias = 0
      if (maxDevFabrica && (maxDevFabrica as Date) >= hoje) {
        const diffMs = (maxDevFabrica as Date).getTime() - hoje.getTime()
        durDias = Math.max(0, Math.round(diffMs / 86400000) + 1)
      }

      agg.push({ nome, horas, linhas, qtd: linhas.length, dataMaxDevFabrica, durDias })
    })

    if (Array.isArray(usuariosCalm) && usuariosCalm.length) {
      const norm = (s: string) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      const listaNorm = new Set(usuariosCalm.map(norm))
      const existentes = new Set(agg.map(r => r.nome.trim()))

      usuariosCalm.forEach(rawNome => {
        const n = String(rawNome ?? '').trim()
        if (n && !existentes.has(n)) {
          agg.push({ nome: n, horas: 0, linhas: [], qtd: 0, dataMaxDevFabrica: '', durDias: 0 })
        }
      })

      const filtered = agg.filter(r => listaNorm.has(norm(r.nome)))
      agg.splice(0, agg.length, ...filtered)
    }

    agg.sort((a, b) => {
      if (b.horas !== a.horas) return b.horas - a.horas
      if ((b.durDias || 0) !== (a.durDias || 0)) return (b.durDias || 0) - (a.durDias || 0)
      return a.nome.localeCompare(b.nome, 'pt-BR')
    })

    return agg
  }, [rows, hoje, usuariosCalm])

  const totalHoras = useMemo(() => recursosAgg.reduce((acc, r) => acc + r.horas, 0), [recursosAgg])
  const totalDemandas = useMemo(() => recursosAgg.reduce((acc, r) => acc + r.qtd, 0), [recursosAgg])

  const chartData = useMemo(() => {
    const labels   = recursosAgg.map(i => i.nome)
    const horas    = recursosAgg.map(i => i.horas)
    const durDias  = recursosAgg.map(i => i.durDias || 0)
    const demandas = recursosAgg.map(i => i.qtd)
    const datasMax = recursosAgg.map(i => i.dataMaxDevFabrica)
    const maxHoras = Math.max(...horas, 1)
    const colors   = horas.map(h => getHeatColor(h, maxHoras))

    return {
      labels,
      datasets: [{
        label: 'Esforço CALM (h)',
        data: horas,
        backgroundColor: colors,
        borderWidth: 0,
      }],
      horas,
      demandas,
      datasMax,
      durDias,
    }
  }, [recursosAgg])

  const chartOptions = useMemo((): ChartOptions<'bar'> => ({
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: context => {
            const idx   = context.dataIndex
            const h     = chartData.horas[idx]   || 0
            const dem   = chartData.demandas[idx] || 0
            const dias  = chartData.durDias[idx]  || 0
            const dataF = chartData.datasMax[idx] || ''
            const lines = [
              ` ${formatNumberBR(h, 0)} h · ${dem} demanda(s)`,
            ]
            if (dias > 0) lines.push(` ${dias} dia(s) até a última entrega`)
            if (dataF)    lines.push(` Última entrega: ${dataF}`)
            return lines
          },
        },
      },
      datalabels: {
        anchor: 'center',
        align: 'center',
        color: '#ffffff',
        clamp: true,
        font: { size: 10, weight: 600 },
        formatter: (val: number, ctx: Context) => {
          if (!val) return ''
          const idx  = ctx.dataIndex
          const dem  = chartData.demandas[idx] || 0
          const dataF = chartData.datasMax[idx] || ''
          const parts = [`${dem} dem. · ${formatNumberBR(val, 0)} h`]
          if (dataF) parts.push(dataF)
          return parts
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: '#f1f5f9' } as never,
        border: { display: false } as never,
        ticks: {
          callback: value => `${Number(value) || 0} h`,
        },
        title: {
          display: true,
          text: 'Esforço CALM (horas)',
          font: { size: 10, weight: 500 },
          color: '#94a3b8',
        },
      },
      y: {
        grid: { display: false } as never,
        border: { display: false } as never,
        ticks: { font: { size: 10 } },
      },
    },
    datasets: { bar: { borderRadius: 6, borderWidth: 0 } as never },
    onClick: (_evt: ChartEvent, elements: ActiveElement[]) => {
      if (!elements.length) return
      const item = recursosAgg[elements[0].index]
      if (!item?.linhas.length) return
      const key = `recursos_${item.nome}`
      setDetail(prev => prev?.key === key ? null :
        { rows: item.linhas, description: `Itens pendentes de "${item.nome}"`, key })
    },
  }), [chartData, recursosAgg])

  const formatCell = useCallback((row: Record<string, unknown>, h: string): string => {
    if (isDateColumn(h)) {
      const d = parseDateAny(row[h])
      return d ? formatDateBR(d) : String(row[h] ?? '')
    }
    return String(row[h] ?? '')
  }, [])

  const getLink = useCallback((row: Record<string, unknown>, h: string) =>
    (row._links as Record<string, string> | undefined)?.[h], [])

  return (
    <>
      <SectionTitle
        badge="Fábrica - Responsável, Esforço CALM"
        subtitle="Visão de carga de trabalho por recurso (Status ≠ Concluído, EF - Entregue preenchida e EF - Aprovação = OK), considerando o Esforço CALM."
      >
        Capacidade • Recursos da Fábrica
      </SectionTitle>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Carga por recurso (horas)</div>
            <div className="card-subtitle">Ordenado por Esforço CALM (decrescente)</div>
          </div>
          <div className="card-total">
            <div className="card-total-number">{formatNumberBR(totalHoras)} h</div>
            <div className="card-total-label">{totalDemandas} demanda(s)</div>
          </div>
        </div>
        <div className="canvas-wrapper">
          <Bar
            key={chartData.labels.join(',')}
            data={{ labels: chartData.labels, datasets: chartData.datasets }}
            options={chartOptions}
          />
        </div>
      </div>

      {detail && (
        <DetailPanel
          rows={detail.rows as unknown as Array<Record<string, unknown>>}
          description={detail.description}
          headers={detailHeaders}
          getLink={getLink}
          formatCell={formatCell}
        />
      )}
    </>
  )
}
