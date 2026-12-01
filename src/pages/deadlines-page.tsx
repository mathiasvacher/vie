import { EntryList } from '../components/entry-card'
import { useVault } from '../context/vault-context'
import type { Entry } from '../types'
import { upcoming } from '../utils/deadlines'

function Block({ title, entries }: { title: string; entries: Entry[] }) {
  if (!entries.length) return null
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
      </div>
      <EntryList entries={entries} />
    </section>
  )
}

export default function DeadlinesPage({ embedded = false }: { embedded?: boolean }) {
  const { entries } = useVault()
  const all = upcoming(entries, null)
  const pick = (f: (d: number) => boolean) => all.filter((x) => f(x.days)).map((x) => x.entry)
  return (
    <>
      {!embedded && <h1 className="page-title">Échéances</h1>}
      <p className="muted page-sub">Fins de validité, renouvellements, dates limites : tout ce qui a une date d'échéance.</p>
      {all.length ? (
        <>
          <Block title="Dépassées" entries={pick((d) => d < 0)} />
          <Block title="Dans les 3 mois" entries={pick((d) => d >= 0 && d <= 90)} />
          <Block title="Plus tard" entries={pick((d) => d > 90)} />
        </>
      ) : (
        <p className="muted tile pad section">
          Aucune échéance. Ajoute une date d'échéance à un document (passeport, bail, contrat…) pour la voir ici.
        </p>
      )}
    </>
  )
}
