import { useVault } from '../../context/vault-context'
import { ageAt, nextBirthday, toISO } from '../../utils/agenda'
import { daysUntil, dueLabel } from '../../utils/format'
import { normalize } from '../../utils/search'
import Icon from '../icon'

/** Widget : prochain anniversaire, avec un bouton pour envoyer un message */
export default function BirthdayWidget() {
  const { birthdays, contacts } = useVault()
  const next = birthdays
    .filter((b) => b.name !== 'Moi')
    .map((b) => {
      const d = nextBirthday(b)
      return { b, date: d, days: daysUntil(toISO(d)), age: ageAt(b, d) }
    })
    .sort((a, b) => a.days - b.days)[0]
  if (!next) return null
  const contact = contacts.find((c) => normalize(c.name) === normalize(next.b.name) && c.phones.length)
  const phone = contact?.phones[0]?.replace(/[^\d+]/g, '')
  return (
    <section className="tile widget bday-widget">
      <span className="eyebrow">Prochain anniversaire</span>
      <div className="widget-main">
        <span className="bday-avatar">🎂</span>
        <span className="entry-main">
          <b>{next.b.name}</b>
          <span className="muted small">
            {next.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            {next.age ? ` · ${next.age} ans` : ''}
          </span>
        </span>
        <span className={`due ${next.days <= 7 ? 'due-soon' : 'due-later'}`}>{next.days === 0 ? "aujourd'hui" : dueLabel(next.days)}</span>
      </div>
      {phone && (
        <a className="btn align-start" href={`sms:${phone}&body=${encodeURIComponent('Joyeux anniversaire ! 🎉')}`}>
          <Icon name="mail" />
          <span>Envoyer un message</span>
        </a>
      )}
    </section>
  )
}
