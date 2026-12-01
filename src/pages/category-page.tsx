import CatIcon from '../components/cat-icon'
import EmptyState from '../components/empty-state'
import EntryGrid from '../components/entry-grid'
import Icon from '../components/icon'
import { useState } from 'react'
import { useVault } from '../context/vault-context'
import { CAT } from '../data/categories'
import type { CategoryId } from '../types'
import { plural } from '../utils/format'

export default function CategoryPage({ cat }: { cat: CategoryId }) {
  const { entries } = useVault()
  const c = CAT[cat]
  const all = entries.filter((e) => e.category === cat)
  const subs = [...new Set(all.map((e) => e.subcategory).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'fr'))
  const [sub, setSub] = useState<string | null>(null)
  const list = sub ? all.filter((e) => e.subcategory === sub) : all
  // Regroupement par sous-catégorie (les fiches sans sous-catégorie à la fin)
  const groups = sub || !subs.length ? [{ label: '', items: list }] : [
    ...subs.map((s) => ({ label: s, items: list.filter((e) => e.subcategory === s) })),
    { label: 'Autres', items: list.filter((e) => !e.subcategory) },
  ].filter((g) => g.items.length)
  return (
    <>
      <div className="page-head">
        <CatIcon id={cat} large />
        <div>
          <h1 className="page-title">{c.label}</h1>
          <p className="muted">{plural(all.length, 'document')}</p>
        </div>
        <a className="btn" href={`#/nouveau/${cat}`}>
          <Icon name="plus" />
          <span>Ajouter</span>
        </a>
      </div>
      {subs.length > 0 && (
        <div className="seg chips" role="group" aria-label="Sous-catégories">
          <button aria-pressed={sub === null} onClick={() => setSub(null)}>
            Tout
          </button>
          {subs.map((s) => (
            <button key={s} aria-pressed={sub === s} onClick={() => setSub(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {all.length ? (
        groups.map((g) => (
          <section key={g.label || 'all'} className={g.label ? 'section' : ''}>
            {g.label && (
              <div className="section-head">
                <h2>{g.label}</h2>
                <span className="muted small">{g.items.length}</span>
              </div>
            )}
            <EntryGrid entries={g.items} />
          </section>
        ))
      ) : (
        <EmptyState text="Aucun document dans cette rubrique." cat={cat} />
      )}
    </>
  )
}
