import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../context/vault-context'
import type { Order, OrderStatus } from '../types'
import { itemsToText, parseItems, STATUS, STATUS_ORDER } from '../utils/orders'
import { toast } from '../utils/toast'
import { today } from '../utils/finance'

export default function OrderSheet({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const { saveOrder, deleteOrder } = useVault()
  const isNew = !order
  const [merchant, setMerchant] = useState(order?.merchant ?? '')
  const [amount, setAmount] = useState(order?.amount != null ? String(order.amount).replace('.', ',') : '')
  const [status, setStatus] = useState<OrderStatus>(order?.status ?? 'ordered')
  const [items, setItems] = useState(itemsToText(order?.items ?? []))
  const [account, setAccount] = useState(order?.account ?? '')
  const [date, setDate] = useState(order ? (order.date ?? '') : today())
  const [eta, setEta] = useState(order?.eta ?? '')
  const [tracking, setTracking] = useState(order?.tracking ?? '')
  const [notes, setNotes] = useState(order?.notes ?? '')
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
    if (!merchant.trim()) return setErr('Indique le site ou le vendeur.')
    const a = amount.trim() ? parseFloat(amount.replace(',', '.').replace(/[^\d.]/g, '')) : null
    if (amount.trim() && !(a! >= 0)) return setErr('Montant invalide (ex. 67,48).')
    setBusy(true)
    try {
      await saveOrder(
        {
          ...(order ?? {}),
          merchant: merchant.trim(),
          amount: a,
          status,
          items: parseItems(items, order?.items),
          account: account.trim(),
          date,
          eta,
          tracking: tracking.trim(),
          notes: notes.trim(),
        },
        order,
      )
      toast(isNew ? 'Commande ajoutée' : 'Commande enregistrée')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!order) return
    if (!armed) return setArmed(true)
    setBusy(true)
    try {
      await deleteOrder(order)
      toast('Commande supprimée')
      onClose()
    } catch (e2) {
      setErr('Suppression impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'Nouvelle commande' : `Modifier ${order.merchant}`} onSubmit={submit}>
        <div className="grab" />
        <h3>{isNew ? 'Nouvelle commande' : order.merchant}</h3>
        <div className="two">
          <label>
            Site / vendeur
            <input autoFocus={isNew} value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="ex. Vinted" />
          </label>
          <label>
            Montant (€)
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="67,48" />
          </label>
        </div>
        <label>
          État
          <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS[s].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>
            Articles <span className="muted small">(un par ligne, « : 14 » pour un prix)</span>
          </span>
          <textarea rows={4} value={items} onChange={(e) => setItems(e.target.value)} placeholder={'New Balance 2010 gris\nT-shirt manches longues : 30'} />
        </label>
        <div className="two">
          <label>
            Date de commande
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>
            <span>
              Livraison estimée <span className="muted small">(facultatif)</span>
            </span>
            <input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
          </label>
        </div>
        <label>
          <span>
            Compte <span className="muted small">(facultatif)</span>
          </span>
          <input value={account} onChange={(e) => setAccount(e.target.value)} placeholder="ex. inutile.mv" />
        </label>
        <label>
          <span>
            Lien de suivi <span className="muted small">(facultatif)</span>
          </span>
          <input type="url" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="https://…" />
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
