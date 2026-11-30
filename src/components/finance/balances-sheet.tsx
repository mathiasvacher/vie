import { useEffect, useState, type FormEvent } from 'react'
import { useVault } from '../../context/vault-context'
import { active, current, eur, today } from '../../utils/finance'
import { toast } from '../../utils/toast'

/** Mise à jour rapide : tous les soldes d'un coup, à une date */
export default function BalancesSheet({ onClose }: { onClose: () => void }) {
  const { accounts, saveAccount } = useVault()
  const list = active(accounts)
  const [date, setDate] = useState(today())
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(list.map((a) => [a.id, String(current(a)).replace('.', ',')])))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const parse = (v: string) => parseFloat(v.replace(/\s/g, '').replace(',', '.'))
  const newTotal = list.reduce((s, a) => s + (Number.isNaN(parse(vals[a.id] ?? '')) ? current(a) : parse(vals[a.id])), 0)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      for (const a of list) {
        const v = parse(vals[a.id] ?? '')
        if (Number.isNaN(v)) continue
        const { id, created_at, updated_at, ...payload } = a
        void id
        void created_at
        void updated_at
        // Un seul relevé par jour et par compte : on remplace celui de la date choisie
        const history = [...payload.history.filter((p) => p.date !== date), { date, amount: v }]
        await saveAccount({ ...payload, history }, a)
      }
      toast('Soldes enregistrés')
      onClose()
    } catch (e2) {
      setErr('Enregistrement impossible : ' + ((e2 as Error).message || 'réessaie.'))
      setBusy(false)
    }
  }

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label="Mettre à jour mes soldes" onSubmit={submit}>
        <div className="grab" />
        <h3>Mettre à jour mes soldes</h3>
        <label>
          Date du relevé
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="balance-inputs">
          {list.map((a) => (
            <label key={a.id} className="balance-row">
              <span className="dot" style={{ background: a.color }} />
              <span className="grow">{a.name}</span>
              <input
                inputMode="decimal"
                value={vals[a.id] ?? ''}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setVals((v) => ({ ...v, [a.id]: e.target.value }))}
                aria-label={`Solde ${a.name}`}
              />
              <span className="muted">€</span>
            </label>
          ))}
        </div>
        <p className="small">
          Nouveau total : <b className="num">{eur(newTotal, 2)}</b>
        </p>
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy || !list.length}>
            {busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  )
}
