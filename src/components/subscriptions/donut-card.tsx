import { SUB_CATS } from '../../data/subscription-categories'
import type { SubCategory, Subscription } from '../../types'
import { eur0, monthly } from '../../utils/subscriptions'

export default function DonutCard({ subs, total }: { subs: Subscription[]; total: number }) {
  const byCat: Partial<Record<SubCategory, number>> = {}
  for (const s of subs) {
    const c = s.category in SUB_CATS ? s.category : 'Autre'
    byCat[c] = (byCat[c] ?? 0) + monthly(s)
  }
  const rows = (Object.entries(byCat) as [SubCategory, number][]).sort((a, b) => b[1] - a[1])
  const R = 60
  const C = 2 * Math.PI * R
  let off = 0

  return (
    <section className="tile sub-card">
      <div className="card-h">
        <h3>Où va l'argent</h3>
      </div>
      <div className="donut-wrap">
        <svg viewBox="0 0 150 150" width="150" height="150" role="img" aria-label="Répartition par catégorie">
          <circle r={R} cx="75" cy="75" fill="none" stroke="var(--background-color-soft)" strokeWidth="18" />
          {rows.map(([c, v]) => {
            const len = (v / total) * C
            const el = (
              <circle
                key={c}
                r={R}
                cx="75"
                cy="75"
                fill="none"
                stroke={SUB_CATS[c]}
                strokeWidth="18"
                strokeDasharray={`${Math.max(0, len - 2)} ${C}`}
                strokeDashoffset={-off}
                transform="rotate(-90 75 75)"
              />
            )
            off += len
            return el
          })}
          <text x="75" y="72" textAnchor="middle" fill="var(--text-color)" className="donut-total">
            {Math.round(total)} €
          </text>
          <text x="75" y="92" textAnchor="middle" fill="var(--grey-text)" className="donut-sub">
            par mois
          </text>
        </svg>
        <div className="legend">
          {rows.map(([c, v]) => (
            <div key={c}>
              <span className="sw" style={{ background: SUB_CATS[c] }} />
              <span className="nm">{c}</span>
              <span className="pc">
                {eur0.format(v)} · {Math.round((v / total) * 100)} %
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
