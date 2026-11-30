import CatIcon from '../components/cat-icon'
import EmptyState from '../components/empty-state'
import { EntryList } from '../components/entry-card'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { CAT } from '../data/categories'
import type { CategoryId } from '../types'
import { plural } from '../utils/format'

export default function CategoryPage({ cat }: { cat: CategoryId }) {
  const { entries } = useVault()
  const c = CAT[cat]
  const list = entries.filter((e) => e.category === cat)
  return (
    <>
      <div className="page-head">
        <CatIcon id={cat} large />
        <div>
          <h1 className="page-title">{c.label}</h1>
          <p className="muted">{plural(list.length, 'fiche')}</p>
        </div>
        <a className="btn" href={`#/nouveau/${cat}`}>
          <Icon name="plus" />
          <span>Ajouter</span>
        </a>
      </div>
      {list.length ? <EntryList entries={list} /> : <EmptyState text="Aucune fiche dans cette rubrique." cat={cat} />}
    </>
  )
}
