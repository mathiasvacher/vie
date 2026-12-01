import { useVault } from '../../context/vault-context'
import { buildAgenda } from '../../utils/agenda'
import { dueLabel } from '../../utils/format'
import Icon from '../icon'

const ICON = { birthday: 'cake', deadline: 'clock', payment: 'abonnements', health: 'stethoscope', delivery: 'box' } as const

/** Widget « Aujourd'hui » : la phrase du jour et les 3 prochains événements */
export default function TodayWidget() {
  const { entries, birthdays, subs, health, orders } = useVault()
  const items = buildAgenda(entries, birthdays, subs, 14, health, orders).filter((i) => i.days >= 0)
  const today = items.filter((i) => i.days === 0)
  const week = items.filter((i) => i.days <= 7)
  const toReturn = orders.filter((o) => o.status === 'to_return').length

  const parts: string[] = []
  if (today.length) parts.push(`Aujourd'hui : ${today.map((i) => i.title).join(', ')}`)
  else if (week.length) parts.push(`${week.length} chose${week.length > 1 ? 's' : ''} cette semaine`)
  else parts.push('Rien de prévu cette semaine')
  if (toReturn) parts.push(`${toReturn} colis à renvoyer`)

  return (
    <section className="tile today-widget">
      <p className="today-line">{parts.join(' · ')}</p>
      {items.length > 0 && (
        <div className="today-list">
          {items.slice(0, 3).map((i) => (
            <a key={i.key} href={i.href} className="today-item" style={{ '--cat': i.color } as React.CSSProperties}>
              <span className="today-icon">
                <Icon name={ICON[i.kind]} size={16} />
              </span>
              <span className="ellipsis">{i.title}</span>
              <span className="muted small">{i.days === 0 ? "aujourd'hui" : dueLabel(i.days)}</span>
            </a>
          ))}
        </div>
      )}
    </section>
  )
}
