import { CAT } from '../data/categories'
import type { Entry } from '../types'
import { daysUntil, dueClass, dueLabel, fmtDate } from '../utils/format'
import CatIcon from './cat-icon'
import Icon from './icon'

export default function EntryCard({ entry }: { entry: Entry }) {
  const c = CAT[entry.category] ?? CAT.autres
  const due = entry.expires ? daysUntil(entry.expires) : null
  return (
    <a className="tile entry-card" href={`#/e/${entry.id}`} style={{ '--cat': c.color } as React.CSSProperties}>
      <CatIcon id={c.id} />
      <span className="entry-main">
        <span className="entry-title">{entry.title}</span>
        <span className="entry-meta">
          {entry.subcategory ? `${c.label} › ${entry.subcategory}` : c.label}
          {entry.date && ` · ${fmtDate(entry.date)}`}
          {entry.files.length > 0 && (
            <>
              {' · '}
              <Icon name="paperclip" size={13} /> {entry.files.length}
            </>
          )}
        </span>
      </span>
      {due !== null && <span className={`due ${dueClass(due)}`}>{dueLabel(due)}</span>}
    </a>
  )
}

export function EntryList({ entries }: { entries: Entry[] }) {
  return (
    <div className="list">
      {entries.map((e) => (
        <EntryCard key={e.id} entry={e} />
      ))}
    </div>
  )
}
