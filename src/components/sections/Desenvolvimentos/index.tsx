import { useState, useMemo, useCallback, useEffect } from 'react'
import { useDashboardStore } from '../../../store/dashboardStore'
import { COLUMN_MAP } from '../../../lib/columnMap'
import { toDateOnly, parseDateAny, formatDateBR } from '../../../lib/dateUtils'
import { formatNumberBR } from '../../../lib/numberUtils'
import { groupBy } from '../../../lib/groupBy'
import { isDateColumn } from '../../../lib/columnMap'
import { SectionTitle } from '../../shared/SectionTitle'
import { MetricCard } from '../../shared/MetricCard'
import { MetricsList } from '../../shared/MetricsList'
import { DetailPanel } from '../../shared/DetailPanel'
import type { Row, DetailState } from '../../../types'

interface Props {
  rows: Row[]
}

export function Desenvolvimentos({ rows }: Props) {
  const detailHeaders = useDashboardStore(s => s.detailHeaders)
  const [detail, setDetail] = useState<DetailState | null>(null)

  const hoje = useMemo(() => toDateOnly(new Date()), [])

  useEffect(() => { setDetail(null) }, [rows])

  const showDetail = useCallback((rows: Row[], description: string, key: string) => {
    setDetail(prev => prev?.key === key ? null : { rows, description, key })
  }, [])

  const todayLabel = hoje.toLocaleDateString('pt-BR')

  const devPrev = useMemo(() => rows.filter(r => r._devPlanejadoDate && r._devPlanejadoDate <= hoje), [rows, hoje])

  const devPrevCounts = useMemo(() => {
    const m = new Map<string, Row[]>()
    m.set('Concluídas', devPrev.filter(r => r._devEntregueDate))
    m.set('Pendentes', devPrev.filter(r => !r._devEntregueDate))
    return m
  }, [devPrev])

  const devAtrasados = useMemo(() => rows.filter(r => {
    const dtFabrica = r._devFabricaDate
    const dtEntregue = r._devEntregueDate
    if (!dtFabrica || dtEntregue) return false
    return dtFabrica < hoje
  }), [rows, hoje])

  const devAtrasadosCounts = useMemo(() => groupBy(devAtrasados, r => String(r[COLUMN_MAP.statusGeral] ?? '') || 'Sem Status'), [devAtrasados])

  const devConc = useMemo(() => rows.filter(r => {
    const st = String(r[COLUMN_MAP.statusGeral] ?? '').toLowerCase()
    return st === 'concluído' || st === 'concluido'
  }), [rows])

  const devConcCounts = useMemo(() => groupBy(devConc, r => String(r[COLUMN_MAP.devStatus] ?? '')), [devConc])

  const devFila = useMemo(() => rows.filter(r => {
    const st = String(r[COLUMN_MAP.statusGeral] ?? '').toLowerCase()
    const efEnt = r._efEntregueDate
    const aprov = String(r[COLUMN_MAP.efAprovacao] ?? '').trim().toUpperCase()
    return st !== 'concluído' && st !== 'concluido' && st !== '' && efEnt && aprov === 'OK'
  }), [rows])

  const devFilaCounts = useMemo(() => groupBy(devFila, r => String(r[COLUMN_MAP.devStatus] ?? '')), [devFila])

  const devPend = useMemo(() => devPrev.filter(r => !r._devEntregueDate), [devPrev])
  const devPendCounts = useMemo(() => groupBy(devPend, r => String(r[COLUMN_MAP.devStatus] ?? '')), [devPend])

  const devSemanaPrev = useMemo(() => rows.filter(r => String(r['Previstas da semana'] ?? '').trim().toUpperCase() === 'X'), [rows])
  const devSemanaPrevHoras = useMemo(() => devSemanaPrev.reduce((acc, r) => acc + (r._horasPlanejadasNum || 0), 0), [devSemanaPrev])
  const devSemanaPrevCounts = useMemo(() => groupBy(devSemanaPrev, r => String(r[COLUMN_MAP.devStatus] ?? '')), [devSemanaPrev])

  const devSemanaEnt = useMemo(() => rows.filter(r => String(r['Entregues na semana'] ?? '').trim().toUpperCase() === 'X'), [rows])
  const devSemanaEntHoras = useMemo(() => devSemanaEnt.reduce((acc, r) => acc + (r._horasPlanejadasNum || 0), 0), [devSemanaEnt])
  const devSemanaEntCounts = useMemo(() => groupBy(devSemanaEnt, r => String(r[COLUMN_MAP.devStatus] ?? '')), [devSemanaEnt])

  const aguardAloc = useMemo(() => rows.filter(r => {
    const aprov = String(r[COLUMN_MAP.efAprovacao] ?? '').trim().toUpperCase()
    const resp = String(r[COLUMN_MAP.fabricaResponsavel] ?? '').trim()
    const st = String(r[COLUMN_MAP.statusGeral] ?? '').trim()
    return aprov === 'OK' && resp === 'Fabrica SPRO' && st === 'Em andamento'
  }), [rows])

  const aguardAlocCounts = useMemo(() => groupBy(aguardAloc, r => String(r[COLUMN_MAP.devStatus] ?? '')), [aguardAloc])

  const formatCell = useCallback((row: Record<string, unknown>, h: string): string => {
    if (isDateColumn(h)) {
      const d = parseDateAny(row[h])
      return d ? formatDateBR(d) : String(row[h] ?? '')
    }
    return String(row[h] ?? '')
  }, [])

  const getLink = useCallback((row: Record<string, unknown>, h: string) =>
    (row._links as Record<string, string> | undefined)?.[h], [])

  const toRecord = (r: Row[]) => r as unknown as Array<Record<string, unknown>>

  return (
    <>
      <SectionTitle
        badge="DEV - Planejado, DEV - Entregue, DEV - Status, Status"
        subtitle="Acompanhamento da execução de desenvolvimento, considerando status do item e pontualidade da fábrica."
      >
        Desenvolvimentos
      </SectionTitle>

      <div className="grid-5">
        <MetricCard
          title="Atrasados Fábrica"
          subtitle={<>Data Fábrica &lt; {todayLabel} e s/ entrega</>}
          bigNumber={devAtrasados.length}
          bigLabel="itens atrasados"
          alert
          totalsText={`${devAtrasados.length} item(s) atrasados`}
          onTotalsClick={devAtrasados.length > 0 ? () => showDetail(devAtrasados, 'Todos os itens com Atraso Fábrica', 'devAtrasoFabrica_All') : undefined}
        >
          <MetricsList countsMap={devAtrasadosCounts} total={devAtrasados.length} onItemClick={(st, lines) => showDetail(lines, `Atrasados Fábrica • Status: "${st}"`, `devAtrasoFabrica_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Previstos até hoje"
          subtitle={<>Desenvolvimentos planejados até &le; {todayLabel}</>}
          bigNumber={devPrev.length}
          bigLabel="itens previstos"
          totalsText={`${devPrev.length} item(s) previstos`}
          onTotalsClick={devPrev.length > 0 ? () => showDetail(devPrev, 'Todos os DEV previstos', 'devPrev_All') : undefined}
        >
          <MetricsList countsMap={devPrevCounts} total={devPrev.length} onItemClick={(st, lines) => showDetail(lines, `DEV previstos • ${st}`, `devPrev_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Concluídos"
          subtitle="Desenvolvimentos concluídos de acordo com status frente ao cronograma"
          bigNumber={devConc.length}
          bigLabel="itens concluídos"
          totalsText={`${devConc.length} item(s) concluídos`}
          onTotalsClick={devConc.length > 0 ? () => showDetail(devConc, 'Todos os DEV concluídos', 'devConc_All') : undefined}
        >
          <MetricsList countsMap={devConcCounts} total={devConc.length} onItemClick={(st, lines) => showDetail(lines, `DEV concluídos • Status "${st}"`, `devConc_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Fila da Fábrica"
          subtitle="EFs aprovadas pela Fábrica e que estão em desenvolvimento"
          bigNumber={devFila.length}
          bigLabel="itens pendentes"
          totalsText={`${devFila.length} item(s) pendentes`}
          onTotalsClick={devFila.length > 0 ? () => showDetail(devFila, 'Todos os DEV pendentes', 'devPend_All') : undefined}
        >
          <MetricsList countsMap={devFilaCounts} total={devFila.length} onItemClick={(st, lines) => showDetail(lines, `DEV pendentes • Status "${st}"`, `devPend_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Pendentes"
          subtitle={<>Desenvolvimentos planejados até &le; {todayLabel}</>}
          bigNumber={devPend.length}
          bigLabel="itens pendentes"
          totalsText={`${devPend.length} item(s) pendentes`}
          onTotalsClick={devPend.length > 0 ? () => showDetail(devPend, 'Todos os DEV pendentes (cronograma)', 'devPendPlan_All') : undefined}
        >
          <MetricsList countsMap={devPendCounts} total={devPend.length} onItemClick={(st, lines) => showDetail(lines, `DEV pendentes • Status "${st}"`, `devPendPlan_${st}`)} />
        </MetricCard>
      </div>

      <div className="grid-3">
        <MetricCard
          title="Previsão da semana"
          subtitle="Itens previstos para a semana atual de acordo com a data de execução do dash"
          bigNumber={`${formatNumberBR(devSemanaPrevHoras)}h`}
          bigLabel={`previstas • ${devSemanaPrev.length} itens`}
          totalsText={`${devSemanaPrev.length} item(s) previstos na semana`}
          onTotalsClick={devSemanaPrev.length > 0 ? () => showDetail(devSemanaPrev, 'Todas as previsões da semana', 'devSemanaPrev_All') : undefined}
        >
          <MetricsList countsMap={devSemanaPrevCounts} total={devSemanaPrev.length} onItemClick={(st, lines) => showDetail(lines, `Previsão da semana • Status "${st}"`, `devSemanaPrev_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Entregas da semana"
          subtitle="Entregas realizadas na semana atual de acordo com a data de execução do dash"
          bigNumber={`${formatNumberBR(devSemanaEntHoras)}h`}
          bigLabel={`entregues • ${devSemanaEnt.length} itens`}
          totalsText={`${devSemanaEnt.length} item(s) entregues na semana`}
          onTotalsClick={devSemanaEnt.length > 0 ? () => showDetail(devSemanaEnt, 'Todas as entregas da semana', 'devSemanaEnt_All') : undefined}
        >
          <MetricsList countsMap={devSemanaEntCounts} total={devSemanaEnt.length} onItemClick={(st, lines) => showDetail(lines, `Entregas da semana • Status "${st}"`, `devSemanaEnt_${st}`)} />
        </MetricCard>

        <MetricCard
          title="Aguardando Alocação"
          subtitle="Itens aprovados e aguardando alocação"
          bigNumber={aguardAloc.length}
          bigLabel="itens aguardando"
          totalsText={`${aguardAloc.length} item(s) aguardando`}
          onTotalsClick={aguardAloc.length > 0 ? () => showDetail(aguardAloc, 'Todos os itens Aguardando Alocação', 'aguardAloc_All') : undefined}
        >
          <MetricsList countsMap={aguardAlocCounts} total={aguardAloc.length} onItemClick={(st, lines) => showDetail(lines, `Aguardando Alocação • Status "${st}"`, `aguardAloc_${st}`)} />
        </MetricCard>
      </div>

      {detail && (
        <DetailPanel
          rows={toRecord(detail.rows)}
          description={detail.description}
          headers={detailHeaders}
          getLink={getLink}
          formatCell={formatCell}
        />
      )}
    </>
  )
}
