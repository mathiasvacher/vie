import { CAT } from '../data/categories'
import type { Birthday, Entry, Subscription } from '../types'
import { daysUntil } from './format'
import { nextDue, today0 } from './subscriptions'

export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** Prochaine date d'anniversaire (aujourd'hui inclus) */
export function nextBirthday(b: { day: number; month: number }, from = today0()) {
  const y = from.getFullYear()
  const mk = (yy: number) => {
    // 29 février → 28 février les années non bissextiles
    const last = new Date(yy, b.month, 0).getDate()
    return new Date(yy, b.month - 1, Math.min(b.day, last))
  }
  const d = mk(y)
  return d >= from ? d : mk(y + 1)
}

/** Âge atteint à la prochaine date d'anniversaire */
export const ageAt = (b: { year?: number | null }, d: Date) => (b.year ? d.getFullYear() - b.year : null)

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export type AgendaKind = 'birthday' | 'deadline' | 'payment'

export interface AgendaItem {
  key: string
  kind: AgendaKind
  date: Date
  days: number
  title: string
  subtitle: string
  href: string
  color: string
}

/** Tous les événements à venir : anniversaires, échéances des fiches, prélèvements */
export function buildAgenda(entries: Entry[], birthdays: Birthday[], subs: Subscription[], horizonDays = 365): AgendaItem[] {
  const t0 = today0()
  const items: AgendaItem[] = []

  for (const b of birthdays) {
    const d = nextBirthday(b, t0)
    const age = ageAt(b, d)
    items.push({
      key: 'b' + b.id,
      kind: 'birthday',
      date: d,
      days: daysUntil(toISO(d)),
      title: b.name,
      subtitle: age ? `${age} ans` : 'Anniversaire',
      href: '#/anniversaires',
      color: '#D9467A',
    })
  }

  for (const e of entries) {
    if (!e.expires) continue
    const days = daysUntil(e.expires)
    items.push({
      key: 'e' + e.id,
      kind: 'deadline',
      date: new Date(e.expires + 'T12:00:00'),
      days,
      title: e.title,
      subtitle: `Échéance · ${CAT[e.category]?.label ?? ''}`,
      href: `#/e/${e.id}`,
      color: CAT[e.category]?.color ?? '#8a7f6c',
    })
  }

  for (const s of subs) {
    const d = nextDue(s, t0)
    if (!d) continue
    items.push({
      key: 's' + s.id,
      kind: 'payment',
      date: d,
      days: daysUntil(toISO(d)),
      title: s.name,
      subtitle: `Prélèvement · ${s.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}`,
      href: '#/abonnements',
      color: '#2f6f5e',
    })
  }

  // Les échéances dépassées restent visibles, le reste est limité à l'horizon
  return items.filter((i) => (i.kind === 'deadline' ? i.days <= horizonDays : i.days >= 0 && i.days <= horizonDays)).sort((a, b) => a.days - b.days)
}
