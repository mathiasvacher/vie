import { useState } from 'react'
import AccountSheet from '../components/finance/account-sheet'
import BalancesSheet from '../components/finance/balances-sheet'
import LineChart from '../components/finance/line-chart'
import Sparkline from '../components/finance/sparkline'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import type { AccountKind } from '../types'
import { balancesReminder, downloadIcs } from '../utils/ics'
import { active, changeSince, current, eur, fmtDay, KINDS, sorted, total, totalSeries } from '../utils/finance'

export default function FinancesPage() {
  const { accounts, accountsAvailable } = useVault()
  const [sheet, setSheet] = useState<'balances' | 'new' | null>(null)
  const list = active(accounts)
  const series = totalSeries(accounts)
  const tot = total(accounts)
  const m1 = changeSince(series, 30)
  const lastUpdate = series.length ? series[series.length - 1].date : null
  const byKind = (Object.keys(KINDS) as AccountKind[])
    .map((k) => ({ k, sum: list.filter((a) => a.kind === k).reduce((s, a) => s + current(a), 0), accs: list.filter((a) => a.kind === k) }))
    .filter((g) => g.accs.length)
  const closed = accounts.filter((a) => a.archived)

  const header = (
    <div className="page-head">
      <div>
        <h1 className="page-title">Comptes</h1>
      </div>
      {accountsAvailable && list.length > 0 && (
        <button className="btn btn-primary" onClick={() => setSheet('balances')}>
          <Icon name="edit" />
          <span>Mettre à jour</span>
        </button>
      )}
    </div>
  )

  if (!accountsAvailable)
    return (
      <>
        {header}
        <div className="tile pad stack">
          <strong>Les finances ne sont pas encore activées sur le serveur.</strong>
          <p className="muted">
            Dans Supabase → SQL Editor, exécute le fichier <code>supabase/migrations/006_finances.sql</code>, puis recharge l'appli.
          </p>
        </div>
      </>
    )

  return (
    <>
      {header}

      {list.length === 0 ? (
        <div className="empty">
          <p>Ajoute les endroits où tu as de l'argent : compte courant, livrets, applis, investissements…</p>
          <button className="btn btn-primary" onClick={() => setSheet('new')}>
            <Icon name="plus" />
            <span>Ajouter un compte</span>
          </button>
        </div>
      ) : (
        <>
          <section className="tile pad fin-hero">
            <span className="eyebrow">Total</span>
            <div className="sub-big num">{eur(tot)}</div>
            <p className="small">
              {m1 ? (
                <span className={m1.abs >= 0 ? 'up' : 'down'}>
                  {m1.abs >= 0 ? '▲' : '▼'} {eur(Math.abs(m1.abs))} ({m1.pct >= 0 ? '+' : ''}
                  {m1.pct.toFixed(1).replace('.', ',')} %) sur 30 jours
                </span>
              ) : (
                <span className="muted">L'évolution apparaîtra après ta prochaine mise à jour des soldes.</span>
              )}
              {lastUpdate && <span className="muted"> · relevé du {fmtDay(lastUpdate)}</span>}
            </p>
            <LineChart data={series} />
          </section>

          <section className="section">
            <div className="section-head">
              <h2>Répartition</h2>
            </div>
            <div className="tile pad stack">
              <div className="stack-bar">
                {byKind.map((g) => (
                  <i key={g.k} style={{ width: `${(g.sum / tot) * 100}%`, background: KINDS[g.k].color }} title={KINDS[g.k].label} />
                ))}
              </div>
              <div className="legend">
                {byKind.map((g) => (
                  <div key={g.k}>
                    <span className="sw" style={{ background: KINDS[g.k].color }} />
                    <span className="nm">{KINDS[g.k].label}</span>
                    <span className="pc">
                      {eur(g.sum)} · {Math.round((g.sum / tot) * 100)} %
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {byKind.map((g) => (
            <section key={g.k} className="section">
              <div className="section-head">
                <h2>{KINDS[g.k].label}</h2>
                <span className="muted small num">{eur(g.sum)}</span>
              </div>
              <div className="tile sub-list bday-list">
                {g.accs
                  .sort((a, b) => current(b) - current(a))
                  .map((a) => {
                    const h = sorted(a.history)
                    const prev = h.length > 1 ? h[h.length - 2].amount : null
                    const diff = prev !== null ? current(a) - prev : null
                    return (
                      <a key={a.id} className="sub-item" href={`#/finances/${a.id}`}>
                        <span className="sub-logo" style={{ background: a.color }}>
                          {a.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="meta">
                          <b>{a.name}</b>
                          <span>{[a.institution, diff ? `${diff > 0 ? '+' : ''}${eur(diff)} depuis le dernier relevé` : null].filter(Boolean).join(' · ') || ' '}</span>
                        </span>
                        <Sparkline values={h.map((p) => p.amount)} color={a.color ?? 'var(--accent)'} />
                        <span className="amt">
                          <b>{eur(current(a))}</b>
                          <span>{Math.round((current(a) / tot) * 100)} %</span>
                        </span>
                      </a>
                    )
                  })}
              </div>
            </section>
          ))}

          <div className="tile pad cal-export section">
            <Icon name="calendar" />
            <span className="small">
              <b>Rappel mensuel</b>
              <br />
              <span className="muted">Une notification le 1er de chaque mois à 19 h pour mettre à jour tes soldes, avec un lien direct vers cette page.</span>
            </span>
            <button className="btn" onClick={() => downloadIcs('rappel-soldes', [balancesReminder(1)])}>
              Ajouter au calendrier
            </button>
          </div>

          <div className="row section">
            <button className="btn" onClick={() => setSheet('new')}>
              <Icon name="plus" />
              <span>Ajouter un compte</span>
            </button>
          </div>

          {closed.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h2>Comptes fermés</h2>
              </div>
              <div className="list">
                {closed.map((a) => (
                  <a key={a.id} className="tile file-row" href={`#/finances/${a.id}`}>
                    <span className="entry-main">
                      <span className="entry-title">{a.name}</span>
                      <span className="entry-meta">{a.history.length} relevés</span>
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {sheet === 'balances' && <BalancesSheet onClose={() => setSheet(null)} />}
      {sheet === 'new' && <AccountSheet account={null} onClose={() => setSheet(null)} />}
    </>
  )
}
