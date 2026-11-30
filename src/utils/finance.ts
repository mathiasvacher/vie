import type { Account, AccountKind, BalancePoint } from '../types'

export const KINDS: Record<AccountKind, { label: string; color: string }> = {
  courant: { label: 'Comptes courants', color: '#3d7fa6' },
  epargne: { label: 'Épargne', color: '#2f7d5b' },
  investissement: { label: 'Investissements', color: '#7b5ea7' },
  autre: { label: 'Autres', color: '#8a7f6c' },
}

export const PALETTE = ['#2f6f5e', '#3d7fa6', '#b9772b', '#7b5ea7', '#c8513f', '#2a9d8f', '#b0477a', '#5f7380']

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const eur = (n: number, digits = 0) =>
  n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: digits, minimumFractionDigits: digits })

export const sorted = (h: BalancePoint[]) => [...h].sort((a, b) => a.date.localeCompare(b.date))

/** Solde d'un compte à une date (dernier relevé connu à cette date) */
export function balanceAt(a: Account, date: string) {
  let v: number | null = null
  for (const p of sorted(a.history)) {
    if (p.date > date) break
    v = p.amount
  }
  return v
}

export const last = <T,>(xs: T[]): T | undefined => xs[xs.length - 1]

export const current = (a: Account) => last(sorted(a.history))?.amount ?? 0

export const active = (accounts: Account[]) => accounts.filter((a) => !a.archived)

export const total = (accounts: Account[]) => active(accounts).reduce((s, a) => s + current(a), 0)

/** Total à chaque date où au moins un solde a été saisi */
export function totalSeries(accounts: Account[]) {
  const acc = active(accounts)
  const dates = [...new Set(acc.flatMap((a) => a.history.map((p) => p.date)))].sort()
  return dates.map((date) => ({ date, value: acc.reduce((s, a) => s + (balanceAt(a, date) ?? 0), 0) }))
}

/** Variation depuis une date (ex. il y a 30 jours) */
export function changeSince(series: { date: string; value: number }[], days: number) {
  if (!series.length) return null
  const d = new Date()
  d.setDate(d.getDate() - days)
  const ref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const before = [...series].reverse().find((p) => p.date <= ref) ?? series[0]
  const end = series[series.length - 1]
  if (before.date === end.date) return null
  return { abs: end.value - before.value, pct: before.value ? ((end.value - before.value) / before.value) * 100 : 0, from: before.date }
}

export const fmtDay = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
