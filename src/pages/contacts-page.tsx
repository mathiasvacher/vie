import { useState } from 'react'
import ContactSheet from '../components/contact-sheet'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { CONTACT_GROUPS, groupColor } from '../data/contact-groups'
import type { Contact } from '../types'
import { initials } from '../utils/subscriptions'
import CopyButton from '../components/copy-button'

const tel = (p: string) => 'tel:' + p.replace(/[^\d+]/g, '')
const maps = (a: string) => 'https://maps.apple.com/?q=' + encodeURIComponent(a)

export default function ContactsPage() {
  const { contacts, contactsAvailable } = useVault()
  const [editing, setEditing] = useState<Contact | null | undefined>(undefined)

  const header = (
    <div className="page-head">
      <div>
        <h1 className="page-title">Contacts utiles</h1>
        <p className="muted">{contacts.length} contact{contacts.length > 1 ? 's' : ''}</p>
      </div>
      {contactsAvailable && (
        <button className="btn btn-primary" onClick={() => setEditing(null)}>
          <Icon name="plus" />
          <span>Ajouter</span>
        </button>
      )}
    </div>
  )

  if (!contactsAvailable)
    return (
      <>
        {header}
        <div className="tile pad stack">
          <strong>Les contacts ne sont pas encore activés sur le serveur.</strong>
          <p className="muted">
            Dans Supabase → SQL Editor, exécute le fichier <code>supabase/migrations/004_contacts_sante.sql</code>, puis recharge l'appli.
          </p>
        </div>
      </>
    )

  return (
    <>
      {header}
      {CONTACT_GROUPS.map((g) => {
        const list = contacts.filter((c) => c.group === g.id).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
        if (!list.length) return null
        return (
          <section key={g.id} className="section">
            <div className="section-head">
              <h2>{g.id}</h2>
              <span className="muted small">{list.length}</span>
            </div>
            <div className="contact-grid">
              {list.map((c) => (
                <article key={c.id} className="tile contact-card">
                  <button className="contact-head" onClick={() => setEditing(c)} aria-label={`Modifier ${c.name}`}>
                    <span className="sub-logo" style={{ background: groupColor(c.group) }}>
                      {initials(c.name)}
                    </span>
                    <span className="meta">
                      <b>{c.name}</b>
                      {c.role && <span className="muted small">{c.role}</span>}
                    </span>
                    <Icon name="edit" size={16} />
                  </button>
                  <div className="contact-actions">
                    {c.phones.map((p) => (
                      <span key={p} className="chip-group">
                        <a className="chip-link" href={tel(p)}>
                          <Icon name="phone" size={15} /> {p}
                        </a>
                        <CopyButton value={p} label="Numéro" />
                      </span>
                    ))}
                    {c.emails.map((m) => (
                      <span key={m} className="chip-group">
                        <a className="chip-link" href={'mailto:' + m}>
                          <Icon name="mail" size={15} /> {m}
                        </a>
                        <CopyButton value={m} label="Email" />
                      </span>
                    ))}
                    {c.address && (
                      <a className="chip-link" href={maps(c.address)} target="_blank" rel="noopener noreferrer">
                        <Icon name="location" size={15} /> {c.address}
                      </a>
                    )}
                  </div>
                  {c.notes && <p className="muted small">{c.notes}</p>}
                </article>
              ))}
            </div>
          </section>
        )
      })}
      {!contacts.length && <p className="muted tile pad">Aucun contact pour l'instant.</p>}
      {editing !== undefined && <ContactSheet key={editing?.id ?? 'new'} contact={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}
