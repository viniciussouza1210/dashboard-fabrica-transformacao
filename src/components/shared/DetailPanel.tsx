interface DetailPanelProps {
  rows: Array<Record<string, unknown>>
  description: string
  headers: string[]
  headerLabel?: (h: string) => string
  getLink?: (row: Record<string, unknown>, header: string) => string | undefined
  formatCell?: (row: Record<string, unknown>, header: string) => string
}

export function DetailPanel({
  rows,
  description,
  headers,
  headerLabel,
  getLink,
  formatCell,
}: DetailPanelProps) {
  if (!rows.length) {
    return (
      <div className="card detail-local active">
        <div className="detail-local-title">Nenhuma linha encontrada para este filtro.</div>
      </div>
    )
  }

  return (
    <div className="card detail-local active">
      <div className="detail-local-title">
        {description} • {rows.length} linha(s)
      </div>
      <div className="detail-local-wrapper">
        <table>
          <thead>
            <tr>
              {headers.map(h => (
                <th key={h}>{headerLabel ? headerLabel(h) : h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {headers.map(h => {
                  const display = formatCell ? formatCell(row, h) : String(row[h] ?? '')
                  const link = getLink?.(row, h)
                  return (
                    <td key={h}>
                      {link ? (
                        <a href={link} target="_blank" rel="noopener noreferrer">
                          {display}
                        </a>
                      ) : (
                        display
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
