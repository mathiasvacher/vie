import { AgendaRow } from '../components/agenda-list'
import { useVault } from '../context/vault-context'
import { buildAgenda, MONTHS, type AgendaKind } from '../utils/agenda'
import { daysUntil } from '../utils/format'
import { birthdayEvent, deadlineEvent, downloadIcs, healthEvent, type IcsEvent } from '../utils/ics'
import Icon from '../components/icon'
import { go } from '../hooks/use-hash-route'
import BirthdaysPage from './birthdays-page'
import DeadlinesPage from './deadlines-page'

/** Filtres, avec leur adresse (#/a-venir/echeances…) */
const FILTERS: { k: AgendaKind | 'all'; slug: string; label: string }[] = [
  { k: 'all', slug: '', label: 'Tout' },
  { k: 'deadline', slug: 'echeances', label: 'Échéances' },
  { k: 'birthday', slug: 'anniversaires', label: 'Anniversaires' },
  { k: 'health', slug: 'sante', label: 'Santé' },
  { k: 'payment', slug: 'prelevements', label: 'Prélèvements' },
  { k: 'delivery', slug: 'livraisons', label: 'Livraisons' },
]

export default function AgendaPage({ slug = '' }: { slug?: string }) {
  const { entries, birthdays, subs, health, orders } = useVault()
  const filter = FILTERS.find((f) => f.slug === slug)?.k ?? 'all'
  const setFilter = (k: AgendaKind | 'all') => go(`/a-venir${FILTERS.find((f) => f.k === k)?.slug ? '/' + FILTERS.find((f) => f.k === k)!.slug : ''}`)
  const all = buildAgenda(entries, birthdays, subs, 365, health, orders)
  const exportAll = () => {
    const evs = [
      ...birthdays.map(birthdayEvent),
      ...entries.filter((e) => e.expires && daysUntil(e.expires) >= 0).map(deadlineEvent),
      ...(health.map(healthEvent).filter(Boolean) as IcsEvent[]),
    ]
    downloadIcs('vie-a-venir', evs)
  }
  const items = all.filter((i) => filter === 'all' || i.kind === filter)
  const late = items.filter((i) => i.days < 0)
  const upcoming = items.filter((i) => i.days >= 0)

  // Regroupement par mois
  const groups: { label: string; items: typeof items }[] = []
  for (const i of upcoming) {
    const label = `${MONTHS[i.date.getMonth()]} ${i.date.getFullYear()}`
    const g = groups[groups.length - 1]
    if (g?.label === label) g.items.push(i)
    else groups.push({ label, items: [i] })
  }

  return (
    <>
      <h1 className="page-title">À venir</h1>
      <p className="muted page-sub">Anniversaires, échéances, rendez-vous et prélèvements des 12 prochains mois.</p>
      <div className="tile pad cal-export section">
        <Icon name="calendar" />
        <span className="small">
          <b>Rappels sur ton iPhone et ton Mac</b>
          <br />
          <span className="muted">
            Ajoute tes anniversaires, échéances et rendez-vous à ton calendrier, avec des rappels. À refaire quand tu en ajoutes de
            nouveaux : les événements déjà ajoutés sont mis à jour, pas dupliqués.
          </span>
        </span>
        <button className="btn" onClick={exportAll}>
          Ajouter au calendrier
        </button>
      </div>
      <div className="seg section" role="group" aria-label="Filtrer">
        {FILTERS.map((f) => (
          <button key={f.k} aria-pressed={filter === f.k} onClick={() => setFilter(f.k)}>
            {f.label}
          </button>
        ))}
      </div>

      {filter === 'birthday' && <BirthdaysPage embedded />}
      {filter === 'deadline' && <DeadlinesPage embedded />}

      {filter !== 'birthday' && filter !== 'deadline' && late.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Dépassées</h2>
          </div>
          <div className="list">
            {late.map((i) => (
              <AgendaRow key={i.key} item={i} />
            ))}
          </div>
        </section>
      )}

      {filter !== 'birthday' && filter !== 'deadline' && groups.map((g) => (
        <section key={g.label} className="section">
          <div className="section-head">
            <h2 className="capitalize">{g.label}</h2>
          </div>
          <div className="list">
            {g.items.map((i) => (
              <AgendaRow key={i.key} item={i} />
            ))}
          </div>
        </section>
      ))}

      {filter !== 'birthday' && filter !== 'deadline' && !items.length && <p className="muted tile pad section">Rien de prévu pour l'instant.</p>}
    </>
  )
}
