import { useState } from 'react'
import { FREQ } from '../../data/subscription-categories'
import type { Subscription } from '../../types'
import { dayFmt, daysFromToday, eur, monthly, relDays } from '../../utils/subscriptions'
import SubLogo from './sub-logo'

type Sort = 'date' | 'amount' | 'name'

export default function SubList({ items, onEdit }: { items: { s: Subscription; d: Date }[]; onEdit: (s: Subscription) => void }) {
  const [sort, setSort] = useState<Sort>('date')
  const rows = [...items]
  if (sort === 'amount') rows.sort((a, b) => monthly(b.s) - monthly(a.s))
  if (sort === 'name') rows.sort((a, b) => a.s.name.localeCompare(b.s.name, 'fr'))
  const seg = (k: Sort, label: string) => (
    <button aria-pressed={sort === k} onClick={() => setSort(k)}>
      {label}
    </button>
  )
  return (
    <section className="tile sub-card">
      <div className="card-h wrap">
        <h3>Mes abonnements</h3>
        <div className="seg" role="group" aria-label="Trier">
          {seg('date', 'Date')}
          {seg('amount', 'Montant')}
          {seg('name', 'A–Z')}
        </div>
      </div>
      <div className="sub-list">
        {rows.map(({ s, d }) => {
          const dd = daysFromToday(d)
          return (
            <button key={s.id} className="sub-item" onClick={() => onEdit(s)} aria-label={`Modifier ${s.name}`}>
              <SubLogo sub={s} />
              <span className="meta">
                <b>{s.name}</b>
                <span>
                  {FREQ[s.every] ?? `Tous les ${s.every} mois`} · le {s.day}
                  {dd <= 7 && <span className="soonpill">{relDays(dd)}</span>}
                </span>
              </span>
              <span className="amt">
                <b>{eur.format(s.amount)}</b>
                <span>{s.every > 1 ? `${eur.format(monthly(s))}/mois` : dayFmt(d)}</span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
