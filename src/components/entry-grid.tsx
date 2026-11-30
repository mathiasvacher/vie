import { CAT } from '../data/categories'
import type { Entry } from '../types'
import { daysUntil, dueClass, dueLabel, fmtDate } from '../utils/format'
import Icon from './icon'

/** Fiches en carrés, à la manière de Google Drive */
export default function EntryGrid({ entries }: { entries: Entry[] }) {
  return (
    <div className="doc-grid">
      {entries.map((e) => {
        const c = CAT[e.category] ?? CAT.autres
        const due = e.expires ? daysUntil(e.expires) : null
        return (
          <a key={e.id} className="tile doc-card" href={`#/e/${e.id}`} style={{ '--cat': c.color } as React.CSSProperties}>
            <span className="doc-thumb">
              <Icon name={c.id} size={34} />
              {e.files.length > 0 && (
                <span className="doc-count">
                  <Icon name="paperclip" size={12} /> {e.files.length}
                </span>
              )}
              {due !== null && <span className={`due doc-due ${dueClass(due)}`}>{dueLabel(due)}</span>}
            </span>
            <span className="doc-info">
              <span className="doc-title">{e.title}</span>
              <span className="doc-meta">{(e.date && fmtDate(e.date)) || e.subcategory || c.label}</span>
            </span>
          </a>
        )
      })}
    </div>
  )
}
