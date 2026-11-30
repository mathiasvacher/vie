import { useVault } from '../../context/vault-context'
import Icon from '../icon'
import { eur, eur0, monthly, nextMonths, relDays, daysFromToday, withNextDue } from '../../utils/subscriptions'

/** Tuile d'accueil : total mensuel, prochain prélèvement et mini-graphique des 8 prochains mois */
export default function SubsTile() {
  const { subs, subsAvailable } = useVault()
  if (!subsAvailable) return null
  const total = subs.reduce((a, s) => a + monthly(s), 0)
  const next = withNextDue(subs)[0]
  const months = nextMonths(subs, 8).map((m) => m.sum)
  const max = Math.max(1, ...months)
  return (
    <a className="subs-tile section" href="#/abonnements" aria-label="Ouvrir Abonnements">
      <div className="row-between">
        <span className="ico">
          <Icon name="abonnements" />
        </span>
        <span className="chip">{subs.length} actifs</span>
      </div>
      <span className="t-name">Abonnements</span>
      <div>
        <div className="t-val num">
          {eur0.format(total)}
          <span> /mois</span>
        </div>
        <div className="t-sub">
          {next ? `Prochain : ${next.s.name} · ${eur.format(next.s.amount)} ${relDays(daysFromToday(next.d))}` : 'Ajoute ton premier abonnement'}
        </div>
      </div>
      <div className="spark" aria-hidden="true">
        {months.map((v, k) => (
          <i key={k} className={k === 0 ? 'on' : ''} style={{ height: `${Math.max(8, (v / max) * 100)}%` }} />
        ))}
      </div>
    </a>
  )
}
