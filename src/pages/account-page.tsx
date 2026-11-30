import { useState, type FormEvent } from 'react'
import AccountSheet from '../components/finance/account-sheet'
import LineChart from '../components/finance/line-chart'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import type { Account } from '../types'
import { current, eur, fmtDay, KINDS, sorted, today } from '../utils/finance'
import { toast } from '../utils/toast'

export default function AccountPage({ id }: { id: string }) {
  const { accounts, saveAccount } = useVault()
  const a = accounts.find((x) => x.id === id)
  const [editing, setEditing] = useState(false)
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  if (!a)
    return (
      <>
        <p className="muted">Compte introuvable.</p>
        <a className="link" href="#/finances">
          Retour aux finances
        </a>
      </>
    )

  const h = sorted(a.history)
  const first = h[0]
  const change = first ? current(a) - first.amount : 0

  const save = async (next: Account['history'], msg: string) => {
    const { id: _id, created_at, updated_at, ...payload } = a
    void _id
    void created_at
    void updated_at
    await saveAccount({ ...payload, history: next }, a)
    toast(msg)
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    const v = parseFloat(amount.replace(/\s/g, '').replace(',', '.'))
    if (Number.isNaN(v)) return toast('Montant invalide', 'error')
    setBusy(true)
    try {
      await save([...a.history.filter((p) => p.date !== date), { date, amount: v, note: note.trim() || undefined }], 'Solde enregistré')
      setAmount('')
      setNote('')
    } catch (e2) {
      toast('Enregistrement impossible : ' + (e2 as Error).message, 'error')
    }
    setBusy(false)
  }

  const removePoint = async (d: string) => {
    if (!confirm(`Supprimer le relevé du ${fmtDay(d)} ?`)) return
    try {
      await save(
        a.history.filter((p) => p.date !== d),
        'Relevé supprimé',
      )
    } catch (e2) {
      toast('Suppression impossible : ' + (e2 as Error).message, 'error')
    }
  }

  return (
    <>
      <a className="back" href="#/finances">
        <Icon name="back" />
        <span>Finances</span>
      </a>
      <div className="page-head">
        <span className="sub-logo" style={{ background: a.color }}>
          {a.name.slice(0, 2).toUpperCase()}
        </span>
        <div>
          <h1 className="page-title">{a.name}</h1>
          <p className="muted">{[KINDS[a.kind].label, a.institution, a.archived && 'fermé'].filter(Boolean).join(' · ')}</p>
        </div>
        <button className="btn" onClick={() => setEditing(true)}>
          <Icon name="edit" />
          <span>Modifier</span>
        </button>
      </div>

      <section className="tile pad fin-hero">
        <span className="eyebrow">Solde</span>
        <div className="sub-big num">{eur(current(a), 2)}</div>
        {h.length > 1 && (
          <p className={`small ${change >= 0 ? 'up' : 'down'}`}>
            {change >= 0 ? '▲' : '▼'} {eur(Math.abs(change), 2)} depuis le {fmtDay(first.date)}
          </p>
        )}
        <LineChart data={h.map((p) => ({ date: p.date, value: p.amount }))} color={a.color} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Ajouter un relevé</h2>
        </div>
        <form className="tile pad add-point" onSubmit={add}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Solde (€)" aria-label="Solde" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (facultatif)" aria-label="Note" />
          <button className="btn btn-primary" disabled={busy || !amount.trim()}>
            Ajouter
          </button>
        </form>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Historique</h2>
          <span className="muted small">{h.length} relevés</span>
        </div>
        <div className="tile sub-list bday-list">
          {[...h].reverse().map((p, i, arr) => {
            const prev = arr[i + 1]
            const d = prev ? p.amount - prev.amount : null
            return (
              <div key={p.date} className="sub-item static">
                <span className="meta">
                  <b>{fmtDay(p.date)}</b>
                  <span>{p.note || ' '}</span>
                </span>
                <span className="amt">
                  <b className="num">{eur(p.amount, 2)}</b>
                  {d !== null && <span className={d >= 0 ? 'up' : 'down'}>{`${d >= 0 ? '+' : ''}${eur(d, 2)}`}</span>}
                </span>
                <button className="btn btn-ghost icon-btn" onClick={() => removePoint(p.date)} aria-label={`Supprimer le relevé du ${fmtDay(p.date)}`}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {a.notes && <p className="muted small section">{a.notes}</p>}
      {editing && <AccountSheet account={a} onClose={() => setEditing(false)} />}
    </>
  )
}
