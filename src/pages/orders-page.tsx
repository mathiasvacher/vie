import { useState } from 'react'
import Icon from '../components/icon'
import OrderSheet from '../components/order-sheet'
import { useVault } from '../context/vault-context'
import type { Order, OrderStatus } from '../types'
import { euro, orderTotal, STATUS, sumOrders } from '../utils/orders'
import { toast } from '../utils/toast'
import { daysUntil } from '../utils/format'

const SECTIONS: { status: OrderStatus[]; title: string; hint: string }[] = [
  { status: ['to_return'], title: 'À renvoyer', hint: 'Colis à préparer et déposer' },
  { status: ['ordered'], title: 'En cours', hint: 'En attente de livraison' },
  { status: ['received'], title: 'Reçues — à trier', hint: 'Garder ou renvoyer ?' },
  { status: ['returned'], title: 'Remboursements attendus', hint: 'Renvoyées, en attente du remboursement' },
]

export default function OrdersPage() {
  const { orders, ordersAvailable, saveOrder } = useVault()
  const [editing, setEditing] = useState<Order | null | undefined>(undefined)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const setViewing = (o: Order | null) => setViewingId(o?.id ?? null)
  const viewing = orders.find((o) => o.id === viewingId) ?? null
  const [showArchive, setShowArchive] = useState(false)
  // Sections repliées, mémorisées sur l'appareil
  const [folded, setFolded] = useState<string[]>(() => JSON.parse(localStorage.getItem('vie-orders-folded') || '[]'))
  const toggleFold = (k: string) =>
    setFolded((f) => {
      const next = f.includes(k) ? f.filter((x) => x !== k) : [...f, k]
      localStorage.setItem('vie-orders-folded', JSON.stringify(next))
      return next
    })

  const save = async (o: Order, patch: Partial<Order>, msg?: string) => {
    const { id, created_at, updated_at, ...payload } = o
    void id
    void created_at
    void updated_at
    try {
      await saveOrder({ ...payload, ...patch }, o)
      if (msg) toast(msg)
    } catch (e) {
      toast('Enregistrement impossible : ' + (e as Error).message, 'error')
    }
  }

  const toggleItem = (o: Order, i: number) => save(o, { items: o.items.map((it, j) => (j === i ? { ...it, done: !it.done } : it)) })

  const by = (s: OrderStatus[]) =>
    orders
      .filter((o) => s.includes(o.status))
      .sort((a, b) => (a.eta || '9999').localeCompare(b.eta || '9999') || a.merchant.localeCompare(b.merchant, 'fr'))
  const archive = by(['refunded', 'done'])

  const header = (
    <div className="page-head">
      <div>
        <h1 className="page-title">Commandes</h1>
      </div>
      {ordersAvailable && (
        <button className="btn btn-primary" onClick={() => setEditing(null)}>
          <Icon name="plus" />
          <span>Ajouter</span>
        </button>
      )}
    </div>
  )

  if (!ordersAvailable)
    return (
      <>
        {header}
        <div className="tile pad stack">
          <strong>Les commandes ne sont pas encore activées sur le serveur.</strong>
          <p className="muted">
            Dans Supabase → SQL Editor, exécute le fichier <code>supabase/migrations/005_commandes.sql</code>, puis recharge l'appli.
          </p>
        </div>
      </>
    )

  const etaText = (o: Order) => {
    if (o.status !== 'ordered' || !o.eta) return null
    const d = daysUntil(o.eta)
    const when = new Date(o.eta + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
    const txt = d < 0 ? `En retard de ${-d} j (prévue le ${when})` : d === 0 ? "Livraison aujourd'hui" : d === 1 ? 'Livraison demain' : `Livraison le ${when} · dans ${d} j`
    return { txt, late: d < 0 }
  }

  /** Carte compacte : vendeur, montant, état, livraison — et 3 boutons */
  const card = (o: Order) => {
    const st = STATUS[o.status]
    const eta = etaText(o)
    return (
      <article key={o.id} className="tile order-card" style={{ '--cat': st.color } as React.CSSProperties}>
        <div className="order-head">
          <span className="meta">
            <b>{o.merchant}</b>
            <span className="muted small">{[st.label, o.account].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="order-amount num">{orderTotal(o) ? euro(orderTotal(o)) : '—'}</span>
        </div>
        {eta && (
          <p className={`small eta ${eta.late ? 'late' : ''}`}>
            <Icon name="box" size={14} /> {eta.txt}
          </p>
        )}
        <div className="order-actions">
          <button className="btn" onClick={() => setViewing(o)}>
            Voir
          </button>
          <button className="btn" onClick={() => setEditing(o)}>
            Modifier
          </button>
          {st.next.slice(0, 1).map((n) => (
            <button key={n.to} className="btn btn-primary" onClick={() => save(o, { status: n.to }, `${o.merchant} : ${STATUS[n.to].label.toLowerCase()}`)}>
              {n.label}
            </button>
          ))}
        </div>
      </article>
    )
  }

  const ordered = by(['ordered'])
  const toReturn = by(['to_return'])
  const refunds = by(['returned'])

  return (
    <>
      {header}
      <div className="kpis">
        <div className="tile kpi">
          <b className="num">{euro(sumOrders(ordered))}</b>
          <span>{ordered.length} en cours</span>
        </div>
        <div className="tile kpi">
          <b className="num">{euro(sumOrders(toReturn))}</b>
          <span>à renvoyer</span>
        </div>
        <div className="tile kpi">
          <b className="num">{euro(sumOrders(refunds))}</b>
          <span>à rembourser</span>
        </div>
      </div>

      {SECTIONS.map((sec) => {
        const list = by(sec.status)
        if (!list.length) return null
        return (
          <section key={sec.title} className="section">
            <button className="section-head fold-head" onClick={() => toggleFold(sec.title)} aria-expanded={!folded.includes(sec.title)}>
              <h2>
                <span className={`fold-arrow${folded.includes(sec.title) ? '' : ' open'}`}>
                  <Icon name="back" size={14} />
                </span>
                {sec.title} <span className="muted small">· {list.length}</span>
              </h2>
              <span className="muted small num">{euro(sumOrders(list))}</span>
            </button>
            {!folded.includes(sec.title) && <div className="order-grid">{list.map(card)}</div>}
          </section>
        )
      })}

      {!orders.length && (
        <div className="empty section">
          <p>Aucune commande pour l'instant.</p>
          <button className="btn btn-primary" onClick={() => setEditing(null)}>
            <Icon name="plus" />
            <span>Ajouter une commande</span>
          </button>
        </div>
      )}

      {archive.length > 0 && (
        <section className="section">
          <button className="btn btn-ghost" onClick={() => setShowArchive((v) => !v)}>
            {showArchive ? 'Masquer' : 'Afficher'} les commandes terminées ({archive.length})
          </button>
          {showArchive && <div className="order-grid section">{archive.map(card)}</div>}
        </section>
      )}

      {viewing && (
        <div className="scrim" onClick={(e) => e.target === e.currentTarget && setViewing(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={viewing.merchant} style={{ '--cat': STATUS[viewing.status].color } as React.CSSProperties}>
            <div className="grab" />
            <div className="order-head">
              <span className="meta">
                <h3>{viewing.merchant}</h3>
                <span className="muted small">{[viewing.account, viewing.date && `commandée le ${new Date(viewing.date + 'T12:00').toLocaleDateString('fr-FR')}`].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="order-amount num">{orderTotal(viewing) ? euro(orderTotal(viewing)) : '—'}</span>
            </div>
            <span className="status-pill">{STATUS[viewing.status].label}</span>
            {etaText(viewing) && (
              <p className={`small eta ${etaText(viewing)!.late ? 'late' : ''}`}>
                <Icon name="box" size={14} /> {etaText(viewing)!.txt}
              </p>
            )}
            {viewing.items.length > 0 ? (
              <ul className="order-items">
                {viewing.items.map((it, i) => (
                  <li key={i}>
                    <button className={`check${it.done ? ' on' : ''}`} onClick={() => toggleItem(viewing, i)} aria-pressed={it.done} aria-label={`Cocher ${it.name}`}>
                      {it.done && <Icon name="check" size={14} />}
                    </button>
                    <span className={it.done ? 'struck' : ''}>{it.name}</span>
                    {it.amount != null && <span className="muted small num">{euro(it.amount)}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">Aucun article détaillé.</p>
            )}
            {viewing.notes && <p className="muted small">{viewing.notes}</p>}
            {viewing.tracking && (
              <a className="btn align-start" href={viewing.tracking} target="_blank" rel="noopener noreferrer">
                <Icon name="external" size={16} />
                <span>Suivre le colis</span>
              </a>
            )}
            <div className="actions">
              {STATUS[viewing.status].next.map((n) => (
                <button key={n.to} className="btn btn-primary" onClick={() => save(viewing, { status: n.to }, `${viewing.merchant} : ${STATUS[n.to].label.toLowerCase()}`)}>
                  {n.label}
                </button>
              ))}
            </div>
            <div className="actions">
              <button
                className="btn"
                onClick={() => {
                  setEditing(viewing)
                  setViewing(null)
                }}
              >
                Modifier
              </button>
              <button className="btn" onClick={() => setViewing(null)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {editing !== undefined && <OrderSheet key={editing?.id ?? 'new'} order={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}
