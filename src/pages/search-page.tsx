import { EntryList } from '../components/entry-card'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { CAT } from '../data/categories'
import type { Attachment, Entry } from '../types'
import { plural } from '../utils/format'
import { matches, parseQuery, score } from '../utils/search'

const fileText = (f: Attachment) => [f.name, ...(f.keywords ?? [])].join(' ')

const entryText = (e: Entry) =>
  [
    e.title,
    e.subcategory,
    CAT[e.category]?.label,
    e.notes,
    e.tags.join(' '),
    ...e.fields.flatMap((f) => [f.label, f.value]),
    ...e.files.map(fileText),
  ]
    .filter(Boolean)
    .join(' ')

export default function SearchPage({ query }: { query: string }) {
  const { entries, contacts, subs, birthdays, health, orders, accounts } = useVault()
  const q = parseQuery(query)

  const hits = entries
    .filter((e) => matches(q, entryText(e)))
    .sort((a, b) => score(q, b.title, entryText(b)) - score(q, a.title, entryText(a)))

  // Documents correspondants, affichés directement
  const docs = entries
    .flatMap((e) => e.files.filter((f) => matches(q, `${fileText(f)} ${e.title}`)).map((f) => ({ f, e })))
    .sort((a, b) => score(q, b.f.name, fileText(b.f)) - score(q, a.f.name, fileText(a.f)))
  const cts = contacts.filter((c) => matches(q, [c.name, c.role, c.group, c.notes, c.address, ...c.phones, ...c.emails].join(' ')))
  const sbs = subs.filter((s) => matches(q, [s.name, s.category, s.notes ?? ''].join(' ')))
  const bds = birthdays.filter((b) => matches(q, [b.name, b.notes ?? '', 'anniversaire'].join(' ')))
  const hs = health.filter((h) => matches(q, [h.title, h.who, h.value, h.notes, 'sante medical'].filter(Boolean).join(' ')))
  const ods = orders.filter((o) => matches(q, [o.merchant, o.account, o.notes, 'commande colis', ...o.items.map((i) => i.name)].filter(Boolean).join(' ')))
  const acs = accounts.filter((a) => matches(q, [a.name, a.institution, a.notes, 'compte banque argent finances epargne'].filter(Boolean).join(' ')))
  const total = hits.length + cts.length + sbs.length + bds.length + hs.length + ods.length + acs.length

  return (
    <>
      <h1 className="page-title">Recherche</h1>
      <p className="muted page-sub">
        {plural(total, 'résultat')} pour « {query} »
      </p>

      {docs.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Fichiers</h2>
            <span className="muted small">{docs.length}</span>
          </div>
          <div className="list">
            {docs.slice(0, 12).map(({ f, e }) =>
              f.kind === 'drive' ? (
                <a key={e.id + f.id} className="tile file-row" href={f.url} target="_blank" rel="noopener noreferrer">
                  <span className="file-icon drive">
                    <Icon name="drive" />
                  </span>
                  <span className="entry-main">
                    <span className="entry-title">{f.name}</span>
                    <span className="entry-meta">{e.title}</span>
                  </span>
                  <Icon name="external" size={18} />
                </a>
              ) : (
                <a key={e.id + f.id} className="tile file-row" href={`#/e/${e.id}`}>
                  <span className="file-icon">
                    <Icon name="file" />
                  </span>
                  <span className="entry-main">
                    <span className="entry-title">{f.name}</span>
                    <span className="entry-meta">{e.title}</span>
                  </span>
                </a>
              ),
            )}
          </div>
        </section>
      )}

      {hits.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Documents</h2>
            <span className="muted small">{hits.length}</span>
          </div>
          <EntryList entries={hits} />
        </section>
      )}

      {cts.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Contacts</h2>
          </div>
          <div className="list">
            {cts.map((c) => (
              <a key={c.id} className="tile file-row" href="#/contacts">
                <span className="file-icon">
                  <Icon name="users" />
                </span>
                <span className="entry-main">
                  <span className="entry-title">{c.name}</span>
                  <span className="entry-meta">{[c.role, ...c.phones].filter(Boolean).join(' · ')}</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {acs.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Comptes</h2>
          </div>
          <div className="list">
            {acs.map((a) => (
              <a key={a.id} className="tile file-row" href={`#/finances/${a.id}`}>
                <span className="file-icon">
                  <Icon name="wallet" />
                </span>
                <span className="entry-main">
                  <span className="entry-title">{a.name}</span>
                  <span className="entry-meta">{a.institution || 'Finances'}</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {ods.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Commandes</h2>
          </div>
          <div className="list">
            {ods.map((o) => (
              <a key={o.id} className="tile file-row" href="#/commandes">
                <span className="file-icon">
                  <Icon name="box" />
                </span>
                <span className="entry-main">
                  <span className="entry-title">{o.merchant}</span>
                  <span className="entry-meta">{o.items.map((i) => i.name).join(', ')}</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {(sbs.length > 0 || bds.length > 0 || hs.length > 0) && (
        <section className="section">
          <div className="section-head">
            <h2>Autres</h2>
          </div>
          <div className="list">
            {sbs.map((s) => (
              <a key={s.id} className="tile file-row" href="#/abonnements">
                <span className="file-icon">
                  <Icon name="abonnements" />
                </span>
                <span className="entry-main">
                  <span className="entry-title">{s.name}</span>
                  <span className="entry-meta">Abonnement · {s.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
                </span>
              </a>
            ))}
            {bds.map((b) => (
              <a key={b.id} className="tile file-row" href="#/anniversaires">
                <span className="file-icon">
                  <Icon name="cake" />
                </span>
                <span className="entry-main">
                  <span className="entry-title">{b.name}</span>
                  <span className="entry-meta">Anniversaire · {b.day}/{b.month}</span>
                </span>
              </a>
            ))}
            {hs.map((h) => (
              <a key={h.id} className="tile file-row" href="#/sante">
                <span className="file-icon">
                  <Icon name="stethoscope" />
                </span>
                <span className="entry-main">
                  <span className="entry-title">{h.title}</span>
                  <span className="entry-meta">Suivi médical{h.value ? ' · ' + h.value : ''}</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {total === 0 && <p className="muted tile pad section">Aucun résultat. Essaie un autre mot (ex. « paie », « iban », « cdi »).</p>}
    </>
  )
}
