interface FilterBarProps {
  frentes: string[]
  currentFrente: string
  onChange: (frente: string) => void
}

export function FilterBar({ frentes, currentFrente, onChange }: FilterBarProps) {
  return (
    <div className="filter-row">
      <label htmlFor="frenteFilter">Frente:</label>
      <select
        id="frenteFilter"
        value={currentFrente}
        onChange={e => onChange(e.target.value)}
      >
        <option value="">Todas as frentes</option>
        {frentes.map(f => (
          <option key={f} value={f}>{f}</option>
        ))}
      </select>
    </div>
  )
}
