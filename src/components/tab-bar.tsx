import Icon from './icon'

export default function TabBar({ active, onAdd }: { active: string; onAdd: () => void }) {
  const on = (k: string) =>
    k === active || (k === 'rubriques' && active.startsWith('c:')) || (k === 'a-venir' && ['echeances', 'anniversaires'].includes(active)) ? 'active' : ''
  return (
    <nav className="tabbar">
      <a href="#/rubriques" className={on('rubriques')}>
        <Icon name="grid" />
        <span>Documents</span>
      </a>
      <a href="#/a-venir" className={on('a-venir')}>
        <Icon name="calendar" />
        <span>À venir</span>
      </a>
      <button className="tab-add" onClick={onAdd} aria-label="Ajouter">
        <Icon name="plus" size={24} />
      </button>
      <a href="#/importants" className={on('importants')}>
        <Icon name="star" />
        <span>Importants</span>
      </a>
      <a href="#/commandes" className={on('commandes')}>
        <Icon name="box" />
        <span>Commandes</span>
      </a>
    </nav>
  )
}
