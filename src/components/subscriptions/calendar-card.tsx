import { useState } from 'react'
import type { Subscription } from '../../types'
import { daysInMonth, dueDateInMonth, eur, monthIdx, monthLong, paysInMonth, subColor, today0 } from '../../utils/subscriptions'
import Icon from '../icon'

const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export default function CalendarCard({ subs }: { subs: Subscription[] }) {
  const [offset, setOffset] = useState(0)
  const [sel, setSel] = useState<number | null>(null)
  const t0 = today0()
  const base = monthIdx(t0) + offset
  const y = Math.floor(base / 12)
  const m = base % 12

  const byDay: Record<number, Subscription[]> = {}
  for (const s of subs) {
    if (!paysInMonth(s, base)) continue
    const d = dueDateInMonth(s, base).getDate()
    ;(byDay[d] ??= []).push(s)
  }
  const first = (new Date(y, m, 1).getDay() + 6) % 7
  const n = daysInMonth(y, m)
  const monthSum = Object.values(byDay)
    .flat()
    .reduce((a, s) => a + (Number(s.amount) || 0), 0)
  const selList = sel ? byDay[sel] : undefined
  const move = (k: number) => {
    setOffset((o) => o + k)
    setSel(null)
  }

  return (
    <section className="tile sub-card">
      <div className="card-h">
        <h3 className="capitalize">{monthLong(y, m)}</h3>
        <div className="calnav">
          <button className="btn icon-btn" aria-label="Mois précédent" onClick={() => move(-1)}>
            <Icon name="back" size={16} />
          </button>
          <button className="btn icon-btn flip" aria-label="Mois suivant" onClick={() => move(1)}>
            <Icon name="back" size={16} />
          </button>
        </div>
      </div>
      <div className="cal">
        {DOW.map((d, i) => (
          <span key={i} className="dow">
            {d}
          </span>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={'e' + i} />
        ))}
        {Array.from({ length: n }, (_, i) => {
          const d = i + 1
          const list = byDay[d] ?? []
          const date = new Date(y, m, d)
          const cls = [list.length && 'has', +date === +t0 && 'today', sel === d && 'sel', date < t0 && 'past'].filter(Boolean).join(' ')
          return (
            <button
              key={d}
              className={cls}
              aria-label={`${d} ${monthLong(y, m)}${list.length ? ', ' + list.map((s) => s.name).join(', ') : ''}`}
              onClick={() => setSel(sel === d ? null : d)}
            >
              {d}
              <span className="dots">
                {list.slice(0, 3).map((s) => (
                  <i key={s.id} style={{ background: subColor(s) }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="dayinfo num">
        {selList
          ? `${sel} : ${selList.map((s) => `${s.name} ${eur.format(s.amount)}`).join(' · ')}`
          : sel
            ? `${sel} : aucun prélèvement`
            : `Total du mois : ${eur.format(monthSum)}`}
      </div>
    </section>
  )
}
