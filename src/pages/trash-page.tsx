import Icon from '../components/icon'
import { useVault, type TrashItem } from '../context/vault-context'
import type { Table } from '../services/backend'
import { toast } from '../utils/toast'

const KIND: Record<Table, string> = {
  entries: 'Document',
  subscriptions: 'Abonnement',
  birthdays: 'Anniversaire',
  contacts: 'Contact',
  health: 'Santé',
  orders: 'Commande',
  finances: 'Compte',
}

export default function TrashPage() {
  const { trash, restoreFromTrash, purgeFromTrash } = useVault()

  const left = (t: TrashItem) => Math.max(0, 30 - Math.floor((Date.now() - new Date(t.deletedAt).getTime()) / 864e5))

  const restore = async (t: TrashItem) => {
    try {
      await restoreFromTrash(t)
      toast(`${t.title} restauré`)
    } catch (e) {
      toast('Restauration impossible : ' + (e as Error).message, 'error')
    }
  }
  const purge = async (t: TrashItem) => {
    if (!confirm(`Supprimer définitivement « ${t.title} » ? Ce sera irréversible.`)) return
    try {
      await purgeFromTrash(t)
      toast('Supprimé définitivement')
    } catch (e) {
      toast('Suppression impossible : ' + (e as Error).message, 'error')
    }
  }
  const emptyAll = async () => {
    if (!confirm(`Vider la corbeille (${trash.length} éléments) ? Ce sera irréversible.`)) return
    for (const t of trash) await purgeFromTrash(t).catch(() => {})
    toast('Corbeille vidée')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Corbeille</h1>
          <p className="muted">Les éléments supprimés restent ici 30 jours, puis disparaissent.</p>
        </div>
        {trash.length > 0 && (
          <button className="btn btn-danger-ghost" onClick={emptyAll}>
            Vider
          </button>
        )}
      </div>
      {trash.length ? (
        <div className="tile sub-list bday-list">
          {trash.map((t) => (
            <div key={t.id} className="sub-item static">
              <span className="meta">
                <b>{t.title}</b>
                <span>
                  {KIND[t.table]} · supprimé le {new Date(t.deletedAt).toLocaleDateString('fr-FR')} · encore {left(t)} j
                </span>
              </span>
              <button className="btn" onClick={() => restore(t)}>
                Restaurer
              </button>
              <button className="btn btn-ghost icon-btn" onClick={() => purge(t)} aria-label={`Supprimer définitivement ${t.title}`}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted tile pad">La corbeille est vide.</p>
      )}
    </>
  )
}
