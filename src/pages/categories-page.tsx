import CatGrid from '../components/cat-grid'
import Icon from '../components/icon'

export default function CategoriesPage() {
  return (
    <>
      <h1 className="page-title">Documents</h1>
      <div className="section quick-links">
        <a className="tile quick-link" href="#/importants">
          <Icon name="star" />
          <span>Importants</span>
        </a>
        <a className="tile quick-link" href="#/abonnements">
          <Icon name="abonnements" />
          <span>Abonnements</span>
        </a>
        <a className="tile quick-link" href="#/commandes">
          <Icon name="box" />
          <span>Commandes</span>
        </a>
        <a className="tile quick-link" href="#/anniversaires">
          <Icon name="cake" />
          <span>Anniversaires</span>
        </a>
        <a className="tile quick-link" href="#/echeances">
          <Icon name="clock" />
          <span>Échéances</span>
        </a>
        <a className="tile quick-link" href="#/sante">
          <Icon name="stethoscope" />
          <span>Suivi médical</span>
        </a>
        <a className="tile quick-link" href="#/contacts">
          <Icon name="users" />
          <span>Contacts</span>
        </a>
        <a className="tile quick-link" href="#/reglages">
          <Icon name="settings" />
          <span>Réglages</span>
        </a>
      </div>
      <div className="section">
        <CatGrid />
      </div>
    </>
  )
}
