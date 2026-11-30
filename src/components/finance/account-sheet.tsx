import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../../context/vault-context'
import { go } from '../../hooks/use-hash-route'
import type { Account, AccountKind } from '../../types'
import { KINDS, PALETTE, today } from '../../utils/finance'
import { toast } from '../../utils/toast'

export default function AccountSheet({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const { saveAccount, deleteAccount, accounts } = useVault()
  const isNew = !account
  const [name, setName] = useState(account?.name ?? '')
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? 'epargne')
  const [institution, setInstitution] = useState(account?.institution ?? '')
  const [color, setColor] = useState(account?.color ?? PALETTE[accounts.length % PALETTE.length])
  const [balance, setBalance] = useState('')
  const [notes, setNotes] = useState(account?.notes ?? '')
  const [archived, setArchived] = useState(!!account?.archived)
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
    if (!name.trim()) return setErr('Donne un nom au compte.')
    const b = balance.trim() ? parseFloat(balance.replace(/\s/g, '').replace(',', '.')) : null
    if (balance.trim() && Number.isNaN(b)) return setErr('Solde invalide (ex. 2 500).')
    setBusy(true)
    try {
      const history = account?.history ?? []
      await saveAccount(
        {
          ...(account ?? {}),
          name: name.trim(),
          kind,
          institution: institution.trim(),
          color,
          notes: notes.trim(),
          archived,
          history: isNew && b !== null ? [{ date: today(), amount: b }] : history,
        },
        account,
      )
      toast(isNew ? 'Compte ajouté' : 'Compte enregistré')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!account) return
    if (!armed) return setArmed(true)
    setBusy(true)
    try {
      await deleteAccount(account)
      toast('Compte supprimé')
      onClose()
      go('/finances')
    } catch (e2) {
      setErr('Suppression impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'Nouveau compte' : `Modifier ${account.name}`} onSubmit={submit}>
        <div className="grab" />
        <h3>{isNew ? 'Nouveau compte' : account.name}</h3>
        <label>
          Nom
          <input autoFocus={isNew} value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Livret A" />
        </label>
        <div className="two">
          <label>
            Type
            <select value={kind} onChange={(e) => setKind(e.target.value as AccountKind)}>
              {(Object.keys(KINDS) as AccountKind[]).map((k) => (
                <option key={k} value={k}>
                  {KINDS[k].label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>
              Banque <span className="muted small">(facultatif)</span>
            </span>
            <input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="ex. Banque Populaire" />
          </label>
        </div>
        {isNew && (
          <label>
            Solde actuel (€)
            <input inputMode="decimal" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="ex. 2 500" />
          </label>
        )}
        <div>
          <span className="small">Couleur</span>
          <div className="swatches">
            {PALETTE.map((c) => (
              <button type="button" key={c} className={`swatch${c === color ? ' on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Couleur ${c}`} />
            ))}
          </div>
        </div>
        <label>
          Notes
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ex. taux 2,4 %, plafond 22 950 €" />
        </label>
        {!isNew && (
          <label className="toggle-row">
            <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
            <span>
              Compte fermé <span className="muted small">(exclu du total, historique conservé)</span>
            </span>
          </label>
        )}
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
            {armed ? 'Confirmer la suppression (historique compris)' : 'Supprimer le compte'}
          </button>
        )}
      </form>
    </div>
  )
}
