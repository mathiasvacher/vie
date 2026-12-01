import { useState } from 'react'
import BirthdaySheet from '../components/birthday-sheet'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import type { Birthday } from '../types'
import { ageAt, MONTHS, nextBirthday, toISO } from '../utils/agenda'
import { daysUntil, dueLabel } from '../utils/format'
import { initials } from '../utils/subscriptions'
import { birthdayEvent, downloadIcs } from '../utils/ics'

export default function BirthdaysPage({ embedded = false }: { embedded?: boolean }) {
  const { birthdays, birthdaysAvailable } = useVault()
  const [editing, setEditing] = useState<Birthday | null | undefined>(undefined)

  const rows = birthdays
    .map((b) => {
      const d = nextBirthday(b)
      return { b, d, days: daysUntil(toISO(d)), age: ageAt(b, d) }
    })
    .sort((a, b) => a.days - b.days)
  const soon = rows.filter((r) => r.days <= 30)

  const header = (
    <div className="page-head">
      <div>
        {!embedded && <h1 className="page-title">Anniversaires</h1>}
        <p className="muted">{birthdays.length} personne{birthdays.length > 1 ? 's' : ''}</p>
      </div>
      {birthdaysAvailable && birthdays.length > 0 && (
        <button className="btn" onClick={() => downloadIcs('anniversaires', birthdays.map(birthdayEvent))} aria-label="Ajouter au calendrier">
          <Icon name="calendar" />
          <span className="hide-mobile">Calendrier</span>
        </button>
      )}
      {birthdaysAvailable && (
        <button className="btn btn-primary" onClick={() => setEditing(null)}>
          <Icon name="plus" />
          <span>Ajouter</span>
        </button>
      )}
    </div>
  )

  if (!birthdaysAvailable)
    return (
      <>
        {header}
        <div className="tile pad stack">
          <strong>Les anniversaires ne sont pas encore activés sur le serveur.</strong>
          <p className="muted">
            Dans Supabase → SQL Editor, exécute le fichier <code>supabase/migrations/003_anniversaires.sql</code>, puis recharge l'appli.
          </p>
        </div>
      </>
    )

  return (
    <>
      {header}
      {soon.length > 0 && (
        <section className="bday-soon">
          {soon.map(({ b, d, days, age }) => (
            <button key={b.id} className="tile bday-card" onClick={() => setEditing(b)}>
              <span className="bday-avatar">{initials(b.name)}</span>
              <b>{b.name}</b>
              <span className="muted small">
                {d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
              <span className={`due ${days <= 7 ? 'due-soon' : 'due-later'}`}>
                {days === 0 ? "🎉 aujourd'hui" : dueLabel(days)}
                {age ? ` · ${age} ans` : ''}
              </span>
            </button>
          ))}
        </section>
      )}

      {rows.length ? (
        MONTHS.map((m, mi) => {
          const list = rows.filter((r) => r.b.month === mi + 1).sort((a, b) => a.b.day - b.b.day)
          if (!list.length) return null
          return (
            <section key={m} className="section">
              <div className="section-head">
                <h2 className="capitalize">{m}</h2>
              </div>
              <div className="tile sub-list bday-list">
                {list.map(({ b, days, age }) => (
                  <button key={b.id} className="sub-item" onClick={() => setEditing(b)}>
                    <span className="bday-day">{b.day}</span>
                    <span className="meta">
                      <b>{b.name}</b>
                      <span>{[age ? `${age} ans` : null, b.notes].filter(Boolean).join(' · ') || ' '}</span>
                    </span>
                    <span className="muted small">{days === 0 ? "aujourd'hui" : dueLabel(days)}</span>
                  </button>
                ))}
              </div>
            </section>
          )
        })
      ) : (
        <div className="empty">
          <p>Aucun anniversaire pour l'instant. Ajoute-les ici, ou importe-les depuis ton Mac (page Importer).</p>
          <button className="btn btn-primary" onClick={() => setEditing(null)}>
            <Icon name="plus" />
            <span>Ajouter un anniversaire</span>
          </button>
        </div>
      )}
      {editing !== undefined && <BirthdaySheet key={editing?.id ?? 'new'} birthday={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}
