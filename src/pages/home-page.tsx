import CatGrid from '../components/cat-grid'
import EmptyState from '../components/empty-state'
import { EntryList } from '../components/entry-card'
import { useVault } from '../context/vault-context'
import { plural } from '../utils/format'
import { buildAgenda } from '../utils/agenda'
import AgendaList from '../components/agenda-list'
import SubsTile from '../components/subscriptions/subs-tile'
import OrdersTile from '../components/orders-tile'

export default function HomePage() {
  const { entries, birthdays, subs, health } = useVault()
  const soon = buildAgenda(entries, birthdays, subs, 60, health)
  return (
    <>
      <h1 className="page-title">Bonjour</h1>
      <p className="muted page-sub">{plural(entries.length, 'fiche')} dans ton coffre.</p>

      <SubsTile />
      <OrdersTile />

      <section className="section">
        <div className="section-head">
          <h2>À venir</h2>
          <a href="#/a-venir" className="link">
            Tout voir
          </a>
        </div>
        {soon.length ? (
          <AgendaList items={soon.slice(0, 6)} />
        ) : (
          <p className="muted tile pad">Rien de prévu dans les 60 prochains jours.</p>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Rubriques</h2>
        </div>
        <CatGrid />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Modifiées récemment</h2>
        </div>
        {entries.length ? <EntryList entries={entries.slice(0, 6)} /> : <EmptyState text="Ton coffre est vide pour l'instant." />}
      </section>
    </>
  )
}
