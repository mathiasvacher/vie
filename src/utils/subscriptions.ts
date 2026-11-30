import { SUB_CATS } from '../data/subscription-categories'
import type { Subscription, SubscriptionPayload } from '../types'

// Les mois sont manipulés comme un index absolu : année × 12 + mois

export const today0 = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate()
export const monthIdx = (d: Date) => d.getFullYear() * 12 + d.getMonth()

function anchorIdx(s: SubscriptionPayload) {
  if (!s.anchor) return 0
  const [y, m] = s.anchor.split('-').map(Number)
  return y * 12 + (m - 1)
}

export function paysInMonth(s: SubscriptionPayload, i: number) {
  const n = s.every || 1
  return (((i - anchorIdx(s)) % n) + n) % n === 0
}

export function dueDateInMonth(s: SubscriptionPayload, i: number) {
  const y = Math.floor(i / 12)
  const m = i % 12
  return new Date(y, m, Math.min(s.day || 1, daysInMonth(y, m)))
}

export function nextDue(s: SubscriptionPayload, from = today0()) {
  const start = monthIdx(from)
  for (let k = 0; k <= (s.every || 1) * 2 + 1; k++) {
    const i = start + k
    if (!paysInMonth(s, i)) continue
    const d = dueDateInMonth(s, i)
    if (d >= from) return d
  }
  return null
}

/** Montant lissé par mois (un prélèvement annuel compte pour 1/12) */
export const monthly = (s: SubscriptionPayload) => (Number(s.amount) || 0) / (s.every || 1)

export const daysFromToday = (d: Date) => Math.round((d.getTime() - today0().getTime()) / 864e5)

export const relDays = (n: number) => (n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} j`)

export const initials = (name: string) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

export const subColor = (s: SubscriptionPayload) => SUB_CATS[s.category] ?? SUB_CATS.Autre

export const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
export const eur0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const monthShort = (i: number) =>
  new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(2000, i, 1)).replace('.', '')
export const monthLong = (y: number, m: number) =>
  new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(y, m, 1))
export const dayFmt = (d: Date) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(d)

/** Abonnements avec leur prochaine échéance, triés du plus proche au plus lointain */
export function withNextDue(subs: Subscription[]) {
  return subs
    .map((s) => ({ s, d: nextDue(s) }))
    .filter((x): x is { s: Subscription; d: Date } => !!x.d)
    .sort((a, b) => a.d.getTime() - b.d.getTime())
}

/** Total prélevé sur les `n` prochains mois, mois par mois */
export function nextMonths(subs: Subscription[], n: number) {
  const ti = monthIdx(today0())
  return Array.from({ length: n }, (_, k) => {
    const i = ti + k
    const parts = subs.filter((s) => paysInMonth(s, i)).map((s) => ({ color: subColor(s), value: Number(s.amount) || 0 }))
    return { i, parts, sum: parts.reduce((a, p) => a + p.value, 0) }
  })
}
