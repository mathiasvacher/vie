import { useVault } from '../../context/vault-context'
import type { IconName } from '../../data/icons'
import { buildAgenda, nextBirthday, toISO } from '../../utils/agenda'
import { daysUntil, dueLabel, plural } from '../../utils/format'
import { euro, sumOrders } from '../../utils/orders'
import { monthly } from '../../utils/subscriptions'
import { changeSince, eur as eur0, total, totalSeries } from '../../utils/finance'
import Icon from '../icon'

interface Tile {
  href: string
  icon: IconName
  color: string
  title: string
  stat: string
  alert?: boolean
}

/** Grille de tuiles : un accès direct à chaque espace, avec un chiffre clé */
export default function HomeTiles() {
  const { entries, subs, orders, birthdays, health, accounts } = useVault()

  const files = entries.reduce((n, e) => n + e.files.length, 0)
  const ordered = orders.filter((o) => o.status === 'ordered')
  const toReturn = orders.filter((o) => o.status === 'to_return')
  const week = buildAgenda(entries, birthdays, subs, 7, health).filter((i) => i.days >= 0)
  const nextB = birthdays.map((b) => ({ b, d: daysUntil(toISO(nextBirthday(b))) })).sort((a, b) => a.d - b.d)[0]
  const nextAppt = health
    .filter((h) => h.kind === 'appointment' && h.date && daysUntil(h.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  const deadlines = entries.filter((e) => e.expires)
  const late = deadlines.filter((e) => daysUntil(e.expires) < 0).length
  const soon = deadlines.filter((e) => daysUntil(e.expires) >= 0 && daysUntil(e.expires) <= 90).length
  const trip = entries
    .filter((e) => e.category === 'voyages' && e.expires && daysUntil(e.expires) >= 0)
    .sort((a, b) => a.expires.localeCompare(b.expires))[0]

  const fin = changeSince(totalSeries(accounts), 30)
  const tiles: Tile[] = [
    {
      href: '#/finances',
      icon: 'wallet',
      color: '#2f7d5b',
      title: 'Finances',
      stat: accounts.length ? `${eur0(total(accounts))}${fin ? ` · ${fin.abs >= 0 ? '+' : ''}${eur0(fin.abs)} / 30 j` : ''}` : 'Ajoute tes comptes',
    },
    { href: '#/rubriques', icon: 'file', color: '#2f6f5e', title: 'Documents', stat: `${plural(entries.length, 'fiche')} · ${files} docs` },
    {
      href: '#/commandes',
      icon: 'box',
      color: '#3d7fa6',
      title: 'Commandes',
      stat: toReturn.length ? `${toReturn.length} à renvoyer` : ordered.length ? `${ordered.length} en cours · ${euro(sumOrders(ordered))}` : 'Rien en cours',
      alert: toReturn.length > 0,
    },
    { href: '#/abonnements', icon: 'abonnements', color: '#7c6cf2', title: 'Abonnements', stat: `${euro(subs.reduce((a, s) => a + monthly(s), 0))} / mois` },
    { href: '#/a-venir', icon: 'calendar', color: '#b9772b', title: 'À venir', stat: week.length ? `${plural(week.length, 'événement')} cette semaine` : 'Semaine calme' },
    {
      href: '#/anniversaires',
      icon: 'cake',
      color: '#d9467a',
      title: 'Anniversaires',
      stat: nextB
        ? nextB.b.name === 'Moi' && nextB.d === 0
          ? "C'est ton anniversaire 🎉"
          : `${nextB.b.name} ${nextB.d === 0 ? "aujourd'hui 🎉" : dueLabel(nextB.d)}`
        : 'Aucun',
      alert: nextB?.d === 0,
    },
    {
      href: '#/sante',
      icon: 'stethoscope',
      color: '#c8513f',
      title: 'Santé',
      stat: nextAppt ? `${nextAppt.title} ${dueLabel(daysUntil(nextAppt.date))}` : 'Aucun rendez-vous',
    },
    {
      href: '#/echeances',
      icon: 'clock',
      color: '#b4412f',
      title: 'Échéances',
      stat: late ? `${late} dépassée${late > 1 ? 's' : ''}` : `${soon} dans les 3 mois`,
      alert: late > 0,
    },
    {
      href: '#/c/voyages',
      icon: 'voyages',
      color: '#2a9d8f',
      title: 'Voyages',
      stat: trip ? `${trip.title.split('—')[0].trim()} ${dueLabel(daysUntil(trip.expires))}` : 'Aucun prévu',
    },
  ]

  return (
    <div className="home-grid">
      {tiles.map((t) => (
        <a key={t.href} className={`tile home-tile${t.alert ? ' alert' : ''}`} href={t.href} style={{ '--cat': t.color } as React.CSSProperties}>
          <span className="cat-icon">
            <Icon name={t.icon} />
          </span>
          <b>{t.title}</b>
          <span className="muted small">{t.stat}</span>
        </a>
      ))}
    </div>
  )
}
