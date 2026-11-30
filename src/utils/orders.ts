import type { Order, OrderItem, OrderStatus } from '../types'

export const STATUS: Record<OrderStatus, { label: string; color: string; next: { to: OrderStatus; label: string }[] }> = {
  ordered: { label: 'En cours', color: '#3d7fa6', next: [{ to: 'received', label: 'Reçue' }] },
  received: {
    label: 'Reçue',
    color: '#2f7d5b',
    next: [
      { to: 'done', label: 'Je garde' },
      { to: 'to_return', label: 'À renvoyer' },
    ],
  },
  to_return: { label: 'À renvoyer', color: '#b7791f', next: [{ to: 'returned', label: 'Renvoyée' }] },
  returned: { label: 'Remboursement attendu', color: '#7b5ea7', next: [{ to: 'refunded', label: 'Remboursée' }] },
  refunded: { label: 'Remboursée', color: '#5f7380', next: [] },
  done: { label: 'Terminée', color: '#5f7380', next: [] },
}

export const STATUS_ORDER: OrderStatus[] = ['ordered', 'received', 'to_return', 'returned', 'refunded', 'done']

export const euro = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

/** Montant d'une commande : montant global, sinon somme des articles */
export const orderTotal = (o: Order) => o.amount ?? o.items.reduce((s, i) => s + (i.amount ?? 0), 0)

export const sumOrders = (list: Order[]) => list.reduce((s, o) => s + orderTotal(o), 0)

/** « Chemise blanche : 14 » → { name, amount } — une ligne par article */
export function parseItems(text: string, previous: OrderItem[] = []): OrderItem[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^[\s*•-]+/, '').trim())
    .filter(Boolean)
    .map((l, i) => {
      const m = l.match(/^(.*?)\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*€?$/)
      const name = (m ? m[1] : l).trim()
      const prev = previous.find((p) => p.name === name) ?? previous[i]
      return { name, amount: m ? parseFloat(m[2].replace(',', '.')) : null, done: prev?.name === name ? prev.done : false }
    })
}

export const itemsToText = (items: OrderItem[]) => items.map((i) => (i.amount != null ? `${i.name} : ${i.amount}` : i.name)).join('\n')
