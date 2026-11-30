import CatGrid from '../components/cat-grid'
import Icon from '../components/icon'

export default function CategoriesPage() {
  return (
    <>
      <h1 className="page-title">Rubriques</h1>
      <div className="section quick-links">
        <a className="tile quick-link" href="#/anniversaires">
          <Icon name="cake" />
          <span>Anniversaires</span>
        </a>
        <a className="tile quick-link" href="#/echeances">
          <Icon name="clock" />
          <span>Échéances</span>
        </a>
        <a className="tile quick-link" href="#/importer">
          <Icon name="upload" />
          <span>Importer</span>
        </a>
      </div>
      <div className="section">
        <CatGrid />
      </div>
    </>
  )
}
