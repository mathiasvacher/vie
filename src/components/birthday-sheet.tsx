import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../context/vault-context'
import type { Birthday } from '../types'
import { MONTHS } from '../utils/agenda'
import { toast } from '../utils/toast'

export default function BirthdaySheet({ birthday, onClose }: { birthday: Birthday | null; onClose: () => void }) {
  const { saveBirthday, deleteBirthday } = useVault()
  const isNew = !birthday
  const [name, setName] = useState(birthday?.name ?? '')
  const [day, setDay] = useState(birthday ? String(birthday.day) : '')
  const [month, setMonth] = useState(birthday?.month ?? new Date().getMonth() + 1)
  const [year, setYear] = useState(birthday?.year ? String(birthday.year) : '')
  const [notes, setNotes] = useState(birthday?.notes ?? '')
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
    const d = parseInt(day, 10)
    const y = year ? parseInt(year, 10) : null
    if (!name.trim()) return setErr('Indique un nom.')
    if (!(d >= 1 && d <= 31)) return setErr('Le jour va de 1 à 31.')
    if (y !== null && !(y > 1900 && y <= new Date().getFullYear())) return setErr("L'année de naissance semble incorrecte.")
    setBusy(true)
    try {
      await saveBirthday({ ...(birthday ?? {}), name: name.trim(), day: d, month, year: y, notes: notes.trim() }, birthday)
      toast(isNew ? 'Anniversaire ajouté' : 'Modifications enregistrées')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!birthday) return
    if (!armed) return setArmed(true)
    setBusy(true)
    try {
      await deleteBirthday(birthday)
      toast(`${birthday.name} supprimé`)
      onClose()
    } catch (e2) {
      setErr('Suppression impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'Nouvel anniversaire' : `Modifier ${birthday.name}`} onSubmit={submit}>
        <div className="grab" />
        <h3>{isNew ? 'Nouvel anniversaire' : birthday.name}</h3>
        <label>
          Nom
          <input autoFocus={isNew} autoComplete="off" placeholder="ex. Maman" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="two">
          <label>
            Jour
            <input type="number" inputMode="numeric" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
          <label>
            Mois
            <select value={month} onChange={(e) => setMonth(+e.target.value)}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <span>
            Année de naissance <span className="muted small">(facultatif, pour l'âge)</span>
          </span>
          <input type="number" inputMode="numeric" placeholder="ex. 1970" value={year} onChange={(e) => setYear(e.target.value)} />
        </label>
        <label>
          <span>
            Notes <span className="muted small">(idées cadeaux, à appeler…)</span>
          </span>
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
