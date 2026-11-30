import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../context/vault-context'
import type { HealthItem, HealthKind } from '../types'
import { toast } from '../utils/toast'

const KIND_LABEL: Record<HealthKind, string> = {
  appointment: 'Rendez-vous',
  vaccine: 'Vaccin',
  treatment: 'Traitement',
  info: 'Info médicale',
}

export default function HealthSheet({ item, kind: presetKind, onClose }: { item: HealthItem | null; kind?: HealthKind; onClose: () => void }) {
  const { saveHealth, deleteHealth } = useVault()
  const isNew = !item
  const [kind, setKind] = useState<HealthKind>(item?.kind ?? presetKind ?? 'appointment')
  const [title, setTitle] = useState(item?.title ?? '')
  const [date, setDate] = useState(item?.date ?? '')
  const [time, setTime] = useState(item?.time ?? '')
  const [who, setWho] = useState(item?.who ?? '')
  const [next, setNext] = useState(item?.next ?? '')
  const [value, setValue] = useState(item?.value ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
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
    if (!title.trim()) return setErr('Indique un intitulé.')
    if (kind === 'appointment' && !date) return setErr('Indique la date du rendez-vous.')
    setBusy(true)
    try {
      await saveHealth({ ...(item ?? {}), kind, title: title.trim(), date, time, who: who.trim(), next, value: value.trim(), notes: notes.trim() }, item)
      toast(isNew ? 'Ajouté au suivi médical' : 'Modifications enregistrées')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!item) return
    if (!armed) return setArmed(true)
    setBusy(true)
    try {
      await deleteHealth(item)
      toast('Supprimé')
      onClose()
    } catch (e2) {
      setErr('Suppression impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  const titleLabel = { appointment: 'Motif', vaccine: 'Vaccin', treatment: 'Médicament / traitement', info: 'Intitulé' }[kind]
  const titlePh = { appointment: 'ex. Contrôle dentaire', vaccine: 'ex. DTP (diphtérie-tétanos-polio)', treatment: 'ex. Ventoline', info: 'ex. Groupe sanguin, Allergies' }[kind]

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'Ajouter au suivi médical' : `Modifier ${item.title}`} onSubmit={submit}>
        <div className="grab" />
        <h3>{isNew ? 'Ajouter au suivi médical' : item.title}</h3>
        {isNew && (
          <div className="seg" role="group" aria-label="Type">
            {(Object.keys(KIND_LABEL) as HealthKind[]).map((k) => (
              <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
        )}
        <label>
          {titleLabel}
          <input autoFocus={isNew} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={titlePh} />
        </label>

        {kind === 'appointment' && (
          <>
            <div className="two">
              <label>
                Date
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label>
                Heure
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
            </div>
            <label>
              Praticien / lieu
              <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="ex. Dentiste — Dr Martin, Bron" />
            </label>
          </>
        )}
        {kind === 'vaccine' && (
          <div className="two">
            <label>
              Date de l'injection
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label>
              Prochain rappel
              <input type="date" value={next} onChange={(e) => setNext(e.target.value)} />
            </label>
          </div>
        )}
        {kind === 'treatment' && (
          <>
            <label>
              Posologie
              <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="ex. 1 comprimé matin et soir" />
            </label>
            <div className="two">
              <label>
                Début
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label>
                Fin
                <input type="date" value={next} onChange={(e) => setNext(e.target.value)} />
              </label>
            </div>
            <label>
              Prescrit par
              <input value={who} onChange={(e) => setWho(e.target.value)} />
            </label>
          </>
        )}
        {kind === 'info' && (
          <label>
            Valeur
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="ex. O+, aucune allergie connue" />
          </label>
        )}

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
