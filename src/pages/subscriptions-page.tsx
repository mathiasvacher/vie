import { useState } from 'react'
import BarsCard from '../components/subscriptions/bars-card'
import CalendarCard from '../components/subscriptions/calendar-card'
import DonutCard from '../components/subscriptions/donut-card'
import SubList from '../components/subscriptions/sub-list'
import SubLogo from '../components/subscriptions/sub-logo'
import SubSheet from '../components/subscriptions/sub-sheet'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import type { Subscription } from '../types'
import { dayFmt, daysFromToday, eur, eur0, monthly, relDays, withNextDue } from '../utils/subscriptions'

export default function SubscriptionsPage() {
  const { subs, subsAvailable } = useVault()
  // undefined = fermée, null = nouvel abonnement
  const [editing, setEditing] = useState<Subscription | null | undefined>(undefined)

  const total = subs.reduce((a, s) => a + monthly(s), 0)
  const upcoming = withNextDue(subs)
  const in30 = upcoming.filter((x) => daysFromToday(x.d) <= 30).reduce((a, x) => a + (Number(x.s.amount) || 0), 0)
  const next = upcoming[0]

  const header = (
    <div className="page-head">
      <div>
        <h1 className="page-title">Abonnements</h1>
      </div>
      {subsAvailable && (
        <button className="btn btn-primary" onClick={() => setEditing(null)}>
          <Icon name="plus" />
          <span>Ajouter</span>
        </button>
      )}
    </div>
  )

  if (!subsAvailable)
    return (
      <>
        {header}
        <div className="tile pad stack">
          <strong>Le suivi des abonnements n'est pas encore activé sur le serveur.</strong>
          <p className="muted">
            Dans Supabase → SQL Editor, exécute le fichier <code>supabase/migrations/002_abonnements.sql</code>, puis recharge l'appli.
          </p>
        </div>
      </>
    )

  return (
    <>
      {header}
      {!subs.length ? (
        <div className="empty">
          <p>
            <strong>Aucun abonnement pour l'instant.</strong>
            <br />
            Ajoute tes prélèvements : montant, jour et fréquence.
          </p>
          <button className="btn btn-primary" onClick={() => setEditing(null)}>
            <Icon name="plus" />
            <span>Ajouter un abonnement</span>
          </button>
        </div>
      ) : (
        <>
          <div className="sub-hero">
            <span className="eyebrow">Total mensuel lissé</span>
            <div className="sub-big num">
              {eur.format(total).replace(/\s?€/, '')}
              <small> € / mois</small>
            </div>
            <div className="kpis">
              <div className="tile kpi">
                <b className="num">{eur0.format(total * 12)}</b>
                <span>par an</span>
              </div>
              <div className="tile kpi">
                <b className="num">{eur0.format(in30)}</b>
                <span>sur 30 jours</span>
              </div>
              <div className="tile kpi">
                <b className="num">{subs.length}</b>
                <span>abonnements</span>
              </div>
            </div>
          </div>

          {next && (
            <section className="tile sub-card">
              <div className="card-h">
                <h3>Prochain prélèvement</h3>
              </div>
              <div className="next">
                <SubLogo sub={next.s} />
                <div className="meta">
                  <b>{next.s.name}</b>
                  <span className="muted small">{dayFmt(next.d)}</span>
                </div>
                <div className="when">
                  <b className="num">{eur.format(next.s.amount)}</b>
                  <span>{relDays(daysFromToday(next.d))}</span>
                </div>
              </div>
            </section>
          )}

          <div className="sub-grid">
            <DonutCard subs={subs} total={total} />
            <BarsCard subs={subs} />
          </div>
          <div className="sub-grid">
            <CalendarCard subs={subs} />
            <SubList items={upcoming} onEdit={setEditing} />
          </div>
          <p className="muted small center">Montants lissés : un prélèvement tous les 2 mois compte pour moitié chaque mois.</p>
        </>
      )}
      {editing !== undefined && <SubSheet key={editing?.id ?? 'new'} sub={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}
