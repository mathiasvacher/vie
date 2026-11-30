import { EntryList } from '../components/entry-card'
import { useVault } from '../context/vault-context'
import { CAT } from '../data/categories'
import { plural } from '../utils/format'

export default function SearchPage({ query }: { query: string }) {
  const { entries } = useVault()
  const q = query.trim().toLowerCase()
  const hits = entries.filter((e) =>
    [e.title, e.subcategory, e.notes, e.tags.join(' '), CAT[e.category]?.label, ...e.fields.flatMap((f) => [f.label, f.value]), ...e.files.map((f) => f.name)]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
  return (
    <>
      <h1 className="page-title">Recherche</h1>
      <p className="muted page-sub">
        {plural(hits.length, 'résultat')} pour « {query} »
      </p>
      <div className="section">
        <EntryList entries={hits} />
      </div>
    </>
  )
}
