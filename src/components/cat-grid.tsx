import { CATEGORIES } from '../data/categories'
import { useVault } from '../context/vault-context'
import { plural } from '../utils/format'
import CatIcon from './cat-icon'

export default function CatGrid() {
  const { entries } = useVault()
  const counts: Record<string, number> = {}
  for (const e of entries) counts[e.category] = (counts[e.category] ?? 0) + 1
  return (
    <div className="cat-grid">
      {CATEGORIES.map((c) => (
        <a key={c.id} className="tile cat-tile" href={`#/c/${c.id}`} style={{ '--cat': c.color } as React.CSSProperties}>
          <CatIcon id={c.id} />
          <span className="cat-name">{c.label}</span>
          <span className="muted small">{plural(counts[c.id] ?? 0, 'document')}</span>
        </a>
      ))}
    </div>
  )
}
