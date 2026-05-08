import { useEffect, useRef, useState } from 'react'

interface FilterBarProps {
  frentes: string[]
  currentFrente: string[]
  onChange: (frente: string[]) => void
}

export function FilterBar({ frentes, currentFrente, onChange }: FilterBarProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  if (!frentes.length) return null

  const allSelected = currentFrente.length === 0

  function toggleFrente(f: string) {
    if (currentFrente.includes(f)) {
      onChange(currentFrente.filter(x => x !== f))
    } else {
      onChange([...currentFrente, f])
    }
  }

  function toggleAll() {
    onChange([])
  }

  const label = allSelected
    ? `Todas as frentes (${frentes.length})`
    : currentFrente.length === 1
      ? currentFrente[0]
      : `${currentFrente.length} frentes selecionadas`

  return (
    <div className="filter-row" style={{ position: 'relative' }} ref={wrapRef}>
      <label>Frente</label>

      <button
        className="filter-dropdown-trigger"
        onClick={() => setOpen(o => !o)}
        type="button"
      >
        <span className="filter-dropdown-label">{label}</span>
        <span className="filter-dropdown-chevron" style={{ transform: open ? 'rotate(180deg)' : undefined }}>
          ▾
        </span>
      </button>

      {!allSelected && (
        <button className="filter-clear-btn" onClick={toggleAll} type="button">
          ✕ Limpar
        </button>
      )}

      {open && (
        <div className="filter-dropdown-panel">
          <label className="filter-checkbox-item filter-checkbox-all">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
            />
            <span>Todas as frentes</span>
            <span className="filter-checkbox-count">{frentes.length}</span>
          </label>

          <div className="filter-dropdown-divider" />

          {frentes.map(f => (
            <label key={f} className="filter-checkbox-item">
              <input
                type="checkbox"
                checked={currentFrente.includes(f)}
                onChange={() => toggleFrente(f)}
              />
              <span>{f}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
