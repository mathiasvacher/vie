import { useVault } from '../context/vault-context'
import { euro, sumOrders } from '../utils/orders'
import Icon from './icon'

/** Carte d'accueil : commandes en cours, retours à faire, remboursements attendus */
export default function OrdersTile() {
  const { orders, ordersAvailable } = useVault()
  if (!ordersAvailable) return null
  const n = (s: string) => orders.filter((o) => o.status === s)
  const ordered = n('ordered')
  const toReturn = n('to_return')
  const refunds = n('returned')
  const received = n('received')
  return (
    <a className="tile orders-tile section" href="#/commandes">
      <span className="cat-icon" style={{ '--cat': '#3d7fa6' } as React.CSSProperties}>
        <Icon name="box" />
      </span>
      <span className="entry-main">
        <span className="entry-title">Commandes</span>
        <span className="entry-meta">
          {orders.length === 0
            ? 'Suis tes colis, retours et remboursements'
            : [
                ordered.length && `${ordered.length} en cours (${euro(sumOrders(ordered))})`,
                received.length && `${received.length} à trier`,
                toReturn.length && `${toReturn.length} à renvoyer`,
                refunds.length && `${euro(sumOrders(refunds))} à rembourser`,
              ]
                .filter(Boolean)
                .join(' · ') || 'Tout est terminé'}
        </span>
      </span>
      <Icon name="back" size={18} />
    </a>
  )
}
