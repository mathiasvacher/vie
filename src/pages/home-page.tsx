import CatGrid from '../components/cat-grid'
import EmptyState from '../components/empty-state'
import { EntryList } from '../components/entry-card'
import { useVault } from '../context/vault-context'
import { plural } from '../utils/format'
import { upcoming } from '../utils/deadlines'
import SubsTile from '../components/subscriptions/subs-tile'

export default function HomePage() {
  const { entries } = useVault()
  const soon = upcoming(entries, 90)
  return (
    <>
      <h1 className="page-title">Bonjour</h1>
      <p className="muted page-sub">{plural(entries.length, 'fiche')} dans ton coffre.</p>

      <SubsTile />

      <section className="section">
        <div className="section-head">
          <h2>Échéances à venir</h2>
          <a href="#/echeances" className="link">
            Tout voir
          </a>
        </div>
        {soon.length ? (
          <EntryList entries={soon.slice(0, 5).map((x) => x.entry)} />
        ) : (
          <p className="muted tile pad">Aucune échéance dans les 90 prochains jours.</p>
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
