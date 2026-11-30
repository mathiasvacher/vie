import type { Entry } from '../types'
import { daysUntil } from './format'

/** Fiches avec échéance, triées de la plus proche à la plus lointaine. */
export function upcoming(entries: Entry[], limitDays: number | null) {
  return entries
    .filter((e) => e.expires)
    .map((entry) => ({ entry, days: daysUntil(entry.expires) }))
    .filter(({ days }) => limitDays == null || days <= limitDays)
    .sort((a, b) => a.days - b.days)
}
