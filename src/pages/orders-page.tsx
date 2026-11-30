import { useState } from 'react'
import Icon from '../components/icon'
import OrderSheet from '../components/order-sheet'
import { useVault } from '../context/vault-context'
import type { Order, OrderStatus } from '../types'
import { euro, orderTotal, STATUS, sumOrders } from '../utils/orders'
import { toast } from '../utils/toast'

const SECTIONS: { status: OrderStatus[]; title: string; hint: string }[] = [
  { status: ['to_return'], title: 'À renvoyer', hint: 'Colis à préparer et déposer' },
  { status: ['ordered'], title: 'En cours', hint: 'En attente de livraison' },
  { status: ['received'], title: 'Reçues — à trier', hint: 'Garder ou renvoyer ?' },
  { status: ['returned'], title: 'Remboursements attendus', hint: 'Renvoyées, en attente du remboursement' },
]

export default function OrdersPage() {
  const { orders, ordersAvailable, saveOrder } = useVault()
  const [editing, setEditing] = useState<Order | null | undefined>(undefined)
  const [showArchive, setShowArchive] = useState(false)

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

  const by = (s: OrderStatus[]) => orders.filter((o) => s.includes(o.status)).sort((a, b) => a.merchant.localeCompare(b.merchant, 'fr'))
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

  const card = (o: Order) => {
    const st = STATUS[o.status]
    const doneCount = o.items.filter((i) => i.done).length
    return (
      <article key={o.id} className="tile order-card" style={{ '--cat': st.color } as React.CSSProperties}>
        <button className="order-head" onClick={() => setEditing(o)} aria-label={`Modifier ${o.merchant}`}>
          <span className="meta">
            <b>{o.merchant}</b>
            <span className="muted small">
              {[o.account, o.items.length > 1 && `${doneCount}/${o.items.length} cochés`, o.date && new Date(o.date + 'T12:00').toLocaleDateString('fr-FR')]
                .filter(Boolean)
                .join(' · ') || ' '}
            </span>
          </span>
          <span className="order-amount num">{orderTotal(o) ? euro(orderTotal(o)) : '—'}</span>
        </button>
        {o.items.length > 0 && (
          <ul className="order-items">
            {o.items.map((it, i) => (
              <li key={i}>
                <button className={`check${it.done ? ' on' : ''}`} onClick={() => toggleItem(o, i)} aria-pressed={it.done} aria-label={`Cocher ${it.name}`}>
                  {it.done && <Icon name="check" size={14} />}
                </button>
                <span className={it.done ? 'struck' : ''}>{it.name}</span>
                {it.amount != null && <span className="muted small num">{euro(it.amount)}</span>}
              </li>
            ))}
          </ul>
        )}
        {o.notes && <p className="muted small">{o.notes}</p>}
        <div className="order-actions">
          <span className="status-pill">{st.label}</span>
          {o.tracking && (
            <a className="btn btn-ghost icon-btn" href={o.tracking} target="_blank" rel="noopener noreferrer" aria-label="Suivre le colis">
              <Icon name="external" size={16} />
            </a>
          )}
          {st.next.map((n) => (
            <button key={n.to} className="btn" onClick={() => save(o, { status: n.to }, `${o.merchant} : ${STATUS[n.to].label.toLowerCase()}`)}>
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
            <div className="section-head">
              <h2>
                {sec.title} <span className="muted small">· {sec.hint}</span>
              </h2>
              <span className="muted small num">{euro(sumOrders(list))}</span>
            </div>
            <div className="order-grid">{list.map(card)}</div>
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

      {editing !== undefined && <OrderSheet key={editing?.id ?? 'new'} order={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}
