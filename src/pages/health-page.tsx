import { useState } from 'react'
import HealthSheet from '../components/health-sheet'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import type { HealthItem, HealthKind } from '../types'
import { daysUntil, dueClass, dueLabel, fmtDate } from '../utils/format'
import { downloadIcs, healthEvent } from '../utils/ics'
import CopyButton from '../components/copy-button'

export default function HealthPage() {
  const { health, healthAvailable, entries } = useVault()
  const [editing, setEditing] = useState<{ item: HealthItem | null; kind?: HealthKind } | null>(null)

  const appts = health.filter((h) => h.kind === 'appointment')
  const upcoming = appts.filter((h) => daysUntil(h.date) >= 0).sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))
  const past = appts.filter((h) => daysUntil(h.date) < 0).sort((a, b) => b.date.localeCompare(a.date))
  const vaccines = health.filter((h) => h.kind === 'vaccine').sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const treatments = health.filter((h) => h.kind === 'treatment')
  const infos = health.filter((h) => h.kind === 'info')
  const healthDocs = entries.filter((e) => e.category === 'sante').length

  const add = (kind: HealthKind) => setEditing({ item: null, kind })
  const when = (h: HealthItem) => `${new Date(h.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${h.time ? ' à ' + h.time.replace(':', ' h ') : ''}`

  const header = (
    <div className="page-head">
      <div>
        <h1 className="page-title">Suivi médical</h1>
        <p className="muted">
          Rendez-vous, vaccins, traitements · <a className="link" href="#/c/sante">{healthDocs} documents santé</a>
        </p>
      </div>
      <a className="btn btn-danger-ghost" href="#/urgence">
        <Icon name="sos" />
        <span>Urgence</span>
      </a>
      {healthAvailable && (
        <button className="btn btn-primary" onClick={() => add('appointment')}>
          <Icon name="plus" />
          <span>Rendez-vous</span>
        </button>
      )}
    </div>
  )

  if (!healthAvailable)
    return (
      <>
        {header}
        <div className="tile pad stack">
          <strong>Le suivi médical n'est pas encore activé sur le serveur.</strong>
          <p className="muted">
            Dans Supabase → SQL Editor, exécute le fichier <code>supabase/migrations/004_contacts_sante.sql</code>, puis recharge l'appli.
          </p>
        </div>
      </>
    )

  const Section = ({ title, kind, children, empty }: { title: string; kind: HealthKind; children: React.ReactNode; empty: string }) => (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        <button className="btn btn-ghost icon-btn" onClick={() => add(kind)} aria-label={`Ajouter : ${title}`}>
          <Icon name="plus" size={18} />
        </button>
      </div>
      {children || <p className="muted tile pad">{empty}</p>}
    </section>
  )

  return (
    <>
      {header}

      <Section title="Prochains rendez-vous" kind="appointment" empty="Aucun rendez-vous à venir.">
        {upcoming.length > 0 && (
          <div className="list">
            {upcoming.map((h) => {
              const d = daysUntil(h.date)
              const ev = healthEvent(h)
              return (
                <div key={h.id} className="tile health-row">
                  <button className="health-main" onClick={() => setEditing({ item: h })}>
                    <span className="cat-icon" style={{ '--cat': '#c8513f' } as React.CSSProperties}>
                      <Icon name="stethoscope" />
                    </span>
                    <span className="entry-main">
                      <span className="entry-title">{h.title}</span>
                      <span className="entry-meta">{[when(h), h.who].filter(Boolean).join(' · ')}</span>
                      {h.notes && <span className="entry-meta">{h.notes}</span>}
                    </span>
                    <span className={`due ${d <= 7 ? 'due-soon' : 'due-later'}`}>{dueLabel(d)}</span>
                  </button>
                  {ev && (
                    <button className="btn btn-ghost cal-btn" onClick={() => downloadIcs(`rdv-${h.title}`, [ev])}>
                      <Icon name="calendar" />
                      <span>Ajouter au calendrier</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section title="Infos médicales" kind="info" empty="Ajoute ton groupe sanguin, tes allergies, antécédents…">
        {infos.length > 0 && (
          <dl className="tile fields">
            {infos.map((h) => (
              <div key={h.id} onClick={() => setEditing({ item: h })} className="clickable">
                <dt>{h.title}</dt>
                <dd>
                  <span>{h.value || '—'}</span>
                  {h.value && <CopyButton value={h.value} label={h.title} />}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Section>

      <Section title="Vaccins" kind="vaccine" empty="Aucun vaccin enregistré.">
        {vaccines.length > 0 && (
          <div className="tile sub-list bday-list">
            {vaccines.map((h) => {
              const d = h.next ? daysUntil(h.next) : null
              return (
                <button key={h.id} className="sub-item" onClick={() => setEditing({ item: h })}>
                  <span className="meta">
                    <b>{h.title}</b>
                    <span>{[h.date && `fait le ${fmtDate(h.date)}`, h.notes].filter(Boolean).join(' · ') || ' '}</span>
                  </span>
                  {d !== null && <span className={`due ${dueClass(d)}`}>rappel {dueLabel(d)}</span>}
                </button>
              )
            })}
          </div>
        )}
      </Section>

      <Section title="Traitements" kind="treatment" empty="Aucun traitement en cours.">
        {treatments.length > 0 && (
          <div className="tile sub-list bday-list">
            {treatments.map((h) => (
              <button key={h.id} className="sub-item" onClick={() => setEditing({ item: h })}>
                <span className="meta">
                  <b>{h.title}</b>
                  <span>{[h.value, h.who, h.next && `jusqu'au ${fmtDate(h.next)}`].filter(Boolean).join(' · ') || ' '}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Section>

      {past.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Historique des rendez-vous</h2>
          </div>
          <div className="tile sub-list bday-list">
            {past.map((h) => (
              <button key={h.id} className="sub-item" onClick={() => setEditing({ item: h })}>
                <span className="meta">
                  <b>{h.title}</b>
                  <span>{[fmtDate(h.date), h.who].filter(Boolean).join(' · ')}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {editing && <HealthSheet key={editing.item?.id ?? 'new-' + editing.kind} item={editing.item} kind={editing.kind} onClose={() => setEditing(null)} />}
    </>
  )
}
