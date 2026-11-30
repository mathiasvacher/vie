import type { Subscription } from '../../types'
import { eur0, monthShort, nextMonths } from '../../utils/subscriptions'

export default function BarsCard({ subs }: { subs: Subscription[] }) {
  const data = nextMonths(subs, 12)
  const max = Math.max(1, ...data.map((d) => d.sum))
  const avg = data.reduce((a, d) => a + d.sum, 0) / data.length
  return (
    <section className="tile sub-card">
      <div className="card-h">
        <h3>12 prochains mois</h3>
        <span className="muted small num">moy. {eur0.format(avg)}</span>
      </div>
      <div className="bars" role="img" aria-label="Montant prélevé chaque mois sur les 12 prochains mois">
        {data.map((d, k) => (
          <div key={d.i} className={`bar${k === 0 ? ' cur' : ''}`}>
            <span className="v">{Math.round(d.sum)}</span>
            <div className="col" style={{ height: `${(d.sum / max) * 100}%` }}>
              {d.parts.map((p, j) => (
                <i key={j} style={{ background: p.color, height: `${(p.value / d.sum) * 100}%` }} />
              ))}
            </div>
            <span className="m">{monthShort(d.i % 12).slice(0, 3)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
