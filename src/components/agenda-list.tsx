import type { AgendaItem } from '../utils/agenda'
import { dueClass, dueLabel } from '../utils/format'
import Icon from './icon'

const ICON = { birthday: 'cake', deadline: 'clock', payment: 'abonnements', health: 'stethoscope', delivery: 'box' } as const

export function AgendaRow({ item }: { item: AgendaItem }) {
  const date = item.date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
  return (
    <a className="tile agenda-row" href={item.href} style={{ '--cat': item.color } as React.CSSProperties}>
      <span className="cat-icon">
        <Icon name={ICON[item.kind]} />
      </span>
      <span className="entry-main">
        <span className="entry-title">{item.title}</span>
        <span className="entry-meta">
          {date} · {item.subtitle}
        </span>
      </span>
      <span className={`due ${item.kind === 'deadline' ? dueClass(item.days) : item.days <= 7 ? 'due-soon' : 'due-later'}`}>{dueLabel(item.days)}</span>
    </a>
  )
}

export default function AgendaList({ items }: { items: AgendaItem[] }) {
  return (
    <div className="list">
      {items.map((i) => (
        <AgendaRow key={i.key} item={i} />
      ))}
    </div>
  )
}
