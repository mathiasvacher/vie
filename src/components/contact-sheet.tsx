import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../context/vault-context'
import { CONTACT_GROUPS } from '../data/contact-groups'
import type { Contact, ContactGroup } from '../types'
import { toast } from '../utils/toast'

const split = (v: string) => v.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)

export default function ContactSheet({ contact, onClose }: { contact: Contact | null; onClose: () => void }) {
  const { saveContact, deleteContact } = useVault()
  const isNew = !contact
  const [name, setName] = useState(contact?.name ?? '')
  const [role, setRole] = useState(contact?.role ?? '')
  const [group, setGroup] = useState<ContactGroup>(contact?.group ?? 'Autres')
  const [phones, setPhones] = useState((contact?.phones ?? []).join(', '))
  const [emails, setEmails] = useState((contact?.emails ?? []).join(', '))
  const [address, setAddress] = useState(contact?.address ?? '')
  const [notes, setNotes] = useState(contact?.notes ?? '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setErr('Indique un nom.')
    setBusy(true)
    try {
      await saveContact(
        { ...(contact ?? {}), name: name.trim(), role: role.trim(), group, phones: split(phones), emails: split(emails), address: address.trim(), notes: notes.trim() },
        contact,
      )
      toast(isNew ? 'Contact ajouté' : 'Modifications enregistrées')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!contact) return
    if (!armed) return setArmed(true)
    setBusy(true)
    try {
      await deleteContact(contact)
      toast(`${contact.name} supprimé`)
      onClose()
    } catch (e2) {
      setErr('Suppression impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'Nouveau contact' : `Modifier ${contact.name}`} onSubmit={submit}>
        <div className="grab" />
        <h3>{isNew ? 'Nouveau contact' : contact.name}</h3>
        <label>
          Nom
          <input autoFocus={isNew} value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Dr Martin" />
        </label>
        <div className="two">
          <label>
            Rôle
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="ex. Dentiste" />
          </label>
          <label>
            Groupe
            <select value={group} onChange={(e) => setGroup(e.target.value as ContactGroup)}>
              {CONTACT_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <span>
            Téléphone(s) <span className="muted small">(séparés par des virgules)</span>
          </span>
          <input inputMode="tel" value={phones} onChange={(e) => setPhones(e.target.value)} />
        </label>
        <label>
          Email(s)
          <input inputMode="email" value={emails} onChange={(e) => setEmails(e.target.value)} />
        </label>
        <label>
          Adresse
          <input value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <label>
          Notes
          <input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {isNew ? 'Ajouter' : 'Enregistrer'}
          </button>
        </div>
        {!isNew && (
          <button type="button" className={`btn btn-danger${armed ? ' armed' : ''}`} onClick={remove} disabled={busy}>
            {armed ? 'Confirmer la suppression' : 'Supprimer'}
          </button>
        )}
      </form>
    </div>
  )
}
