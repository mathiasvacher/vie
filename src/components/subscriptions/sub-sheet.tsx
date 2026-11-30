import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../../context/vault-context'
import { FREQ, SUB_CAT_NAMES } from '../../data/subscription-categories'
import type { SubCategory, Subscription } from '../../types'
import { nextDue, today0 } from '../../utils/subscriptions'
import { toast } from '../../utils/toast'

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

/** Feuille d'ajout / modification d'un abonnement (s'ouvre par le bas sur iPhone) */
export default function SubSheet({ sub, onClose }: { sub: Subscription | null; onClose: () => void }) {
  const { saveSub, deleteSub } = useVault()
  const isNew = !sub
  const nd = sub ? nextDue(sub) : null
  const [name, setName] = useState(sub?.name ?? '')
  const [amount, setAmount] = useState(sub ? String(sub.amount).replace('.', ',') : '')
  const [day, setDay] = useState(sub ? String(sub.day) : '')
  const [every, setEvery] = useState(sub?.every ?? 1)
  const [category, setCategory] = useState<SubCategory>(sub?.category ?? 'Autre')
  const [anchor, setAnchor] = useState(sub?.anchor ?? ym(nd ?? today0()))
  const [notes, setNotes] = useState(sub?.notes ?? '')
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
    const a = parseFloat(amount.replace(',', '.').replace(/[^\d.]/g, ''))
    const d = parseInt(day, 10)
    if (!name.trim()) return setErr("Donne un nom à l'abonnement.")
    if (!(a > 0)) return setErr('Le montant doit être un nombre positif, ex. 9,99.')
    if (!(d >= 1 && d <= 31)) return setErr('Le jour de prélèvement va de 1 à 31.')
    setBusy(true)
    try {
      await saveSub(
        { name: name.trim(), amount: Math.round(a * 100) / 100, day: d, every, category, anchor: every > 1 ? anchor : null, notes: notes.trim() },
        sub,
      )
      toast(isNew ? 'Abonnement ajouté' : 'Modifications enregistrées')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie dans un instant.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!sub) return
    if (!armed) return setArmed(true)
    setBusy(true)
    try {
      await deleteSub(sub)
      toast(`${sub.name} supprimé`)
      onClose()
    } catch (e2) {
      setErr('Suppression impossible : ' + ((e2 as Error).message || 'réessaie dans un instant.'))
      setBusy(false)
    }
  }

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'Nouvel abonnement' : `Modifier ${sub.name}`} onSubmit={submit}>
        <div className="grab" />
        <h3>{isNew ? 'Nouvel abonnement' : sub.name}</h3>
        <label>
          Nom
          <input autoFocus={isNew} autoComplete="off" placeholder="ex. Netflix" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="two">
          <label>
            Montant (€)
            <input inputMode="decimal" placeholder="9,99" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label>
            Jour du mois
            <input type="number" inputMode="numeric" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
        </div>
        <div className="two">
          <label>
            Fréquence
            <select value={every} onChange={(e) => setEvery(+e.target.value)}>
              {Object.entries(FREQ).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            Catégorie
            <select value={category} onChange={(e) => setCategory(e.target.value as SubCategory)}>
              {SUB_CAT_NAMES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        {every > 1 && (
          <label>
            Mois du prochain prélèvement
            <input type="month" value={anchor} onChange={(e) => setAnchor(e.target.value)} />
          </label>
        )}
        <label>
          <span>
            Notes <span className="muted small">(facultatif)</span>
          </span>
          <input placeholder="ex. résiliable en ligne, engagement jusqu'en juin" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
