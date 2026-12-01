import Icon from './icon'

export default function TabBar({ active, onAdd }: { active: string; onAdd: () => void }) {
  const on = (k: string) => (k === active || (k === 'rubriques' && active.startsWith('c:')) ? 'active' : '')
  return (
    <nav className="tabbar">
      <a href="#/" className={on('home')}>
        <Icon name="home" />
        <span>Accueil</span>
      </a>
      <a href="#/rubriques" className={on('rubriques')}>
        <Icon name="grid" />
        <span>Documents</span>
      </a>
      <button className="tab-add" onClick={onAdd} aria-label="Ajouter">
        <Icon name="plus" size={24} />
      </button>
      <a href="#/a-venir" className={on('a-venir')}>
        <Icon name="calendar" />
        <span>À venir</span>
      </a>
      <a href="#/finances" className={on('finances')}>
        <Icon name="wallet" />
        <span>Finances</span>
      </a>
    </nav>
  )
}
