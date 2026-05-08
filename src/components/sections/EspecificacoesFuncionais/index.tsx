import { useState, useMemo, useCallback, useEffect } from 'react'
import { useDashboardStore } from '../../../store/dashboardStore'
import { COLUMN_MAP } from '../../../lib/columnMap'
import { toDateOnly, parseDateAny, formatDateBR } from '../../../lib/dateUtils'
import { groupBy } from '../../../lib/groupBy'
import { isDateColumn } from '../../../lib/columnMap'
import { SectionTitle } from '../../shared/SectionTitle'
import { MetricCard } from '../../shared/MetricCard'
import { MetricsList } from '../../shared/MetricsList'
import { DetailPanel } from '../../shared/DetailPanel'
import { EFCharts } from './EFCharts'
import type { Row, DetailState } from '../../../types'

interface Props {
  rows: Row[]
}

export function EspecificacoesFuncionais({ rows }: Props) {
  const detailHeaders = useDashboardStore(s => s.detailHeaders)
  const [detail, setDetail] = useState<DetailState | null>(null)

  const hoje = useMemo(() => toDateOnly(new Date()), [])

  useEffect(() => { setDetail(null) }, [rows])

  const showDetail = useCallback((rows: Row[], description: string, key: string) => {
    setDetail(prev => prev?.key === key ? null : { rows, description, key })
  }, [])

  const efPrev = useMemo(() => rows.filter(r => r._efPlanejadaDate && r._efPlanejadaDate <= hoje), [rows, hoje])
  const efConc = useMemo(() => rows.filter(r => r._efEntregueDate), [rows])

  const efPrevCounts = useMemo(() => {
    const m = new Map<string, Row[]>()
    m.set('Concluídas', efPrev.filter(r => r._efEntregueDate))
    m.set('Pendentes', efPrev.filter(r => !r._efEntregueDate))
    return m
  }, [efPrev])

  const efConcCounts = useMemo(() => groupBy(efConc, r => String(r[COLUMN_MAP.efStatus] ?? '')), [efConc])

  const efAprovAll = useMemo(() => {
    const comAprov = efConc.filter(r => String(r[COLUMN_MAP.efAprovacao] ?? '').trim() !== '' && !r._devEntregueDate)
    const semAprov = efConc.filter(r => String(r[COLUMN_MAP.efAprovacao] ?? '').trim() === '' && !r._devEntregueDate)
    return [...comAprov, ...semAprov]
  }, [efConc])

  const efAprovCounts = useMemo(() => groupBy(efAprovAll, r => {
    const aprov = String(r[COLUMN_MAP.efAprovacao] ?? '').trim()
    return aprov === '' ? 'Pendente' : aprov
  }), [efAprovAll])

  const efPend = useMemo(() => efPrev.filter(r => !r._efEntregueDate), [efPrev])
  const efPendCounts = useMemo(() => groupBy(efPend, r => String(r[COLUMN_MAP.efStatus] ?? '')), [efPend])

  const todayLabel = hoje.toLocaleDateString('pt-BR')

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
        badge="EF - Planejada, EF - Entregue, EF - Status, EF - Aprovação"
        subtitle="Análise de execução, aprovação e pontualidade das especificações funcionais previstas até a data de hoje."
      >
        Especificações Funcionais
      </SectionTitle>

      <EFCharts efConc={efConc} allRows={rows} onDetailOpen={showDetail} />

      <div className="grid-ef">
        <MetricCard
          title="Previstas até hoje"
          subtitle={<>EF - Planejada &le; {todayLabel}</>}
          bigNumber={efPrev.length}
          bigLabel="itens previstos"
          totalsText={`${efPrev.length} item(s) previstas`}
          onTotalsClick={efPrev.length > 0 ? () => showDetail(efPrev, 'Todas as EF previstas até hoje', 'efPrev_All') : undefined}
        >
          <MetricsList countsMap={efPrevCounts} total={efPrev.length} onItemClick={(st, lines) => showDetail(lines, `EF previstas • ${st}`, `efPrev_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Concluídas"
          subtitle="EFs concluídas até hoje"
          bigNumber={efConc.length}
          bigLabel="itens concluídos"
          totalsText={`${efConc.length} item(s) concluídas`}
          onTotalsClick={efConc.length > 0 ? () => showDetail(efConc, 'Todas as EF concluídas', 'efConc_All') : undefined}
        >
          <MetricsList countsMap={efConcCounts} total={efConc.length} onItemClick={(st, lines) => showDetail(lines, `EF concluídas • Status "${st}"`, `efConc_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Aprovações"
          subtitle="Status de aprovação das EFs na Fábrica"
          bigNumber={efAprovAll.length}
          bigLabel="itens avaliados"
          totalsText={`${efAprovAll.length} item(s) avaliados/pendentes`}
          onTotalsClick={efAprovAll.length > 0 ? () => showDetail(efAprovAll, 'Todas as EFs avaliadas ou pendentes de aprovação', 'efAprov_All') : undefined}
        >
          <MetricsList countsMap={efAprovCounts} total={efAprovAll.length} onItemClick={(ap, lines) => showDetail(lines, `Aprovação das EFs • "${ap}"`, `efAprov_${ap}`)} />
        </MetricCard>

        <MetricCard
          title="Pendentes"
          subtitle="EFs que não foram entregues para início na Fábrica"
          bigNumber={efPend.length}
          bigLabel="itens pendentes"
          totalsText={`${efPend.length} item(s) pendentes`}
          onTotalsClick={efPend.length > 0 ? () => showDetail(efPend, 'Todas as EF pendentes', 'efPend_All') : undefined}
        >
          <MetricsList countsMap={efPendCounts} total={efPend.length} onItemClick={(st, lines) => showDetail(lines, `EF pendentes • Status "${st}"`, `efPend_${st}`)} />
        </MetricCard>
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
