import Icon from './icon'

export default function TabBar({ active }: { active: string }) {
  const on = (k: string) => (k === active || (k === 'rubriques' && active.startsWith('c:')) ? 'active' : '')
  return (
    <nav className="tabbar">
      <a href="#/" className={on('home')}>
        <Icon name="home" />
        <span>Accueil</span>
      </a>
      <a href="#/rubriques" className={on('rubriques')}>
        <Icon name="grid" />
        <span>Rubriques</span>
      </a>
      <a href="#/nouveau" className="tab-add" aria-label="Nouvelle fiche">
        <Icon name="plus" size={24} />
      </a>
      <a href="#/echeances" className={on('echeances')}>
        <Icon name="clock" />
        <span>Échéances</span>
      </a>
      <a href="#/abonnements" className={on('abonnements')}>
        <Icon name="abonnements" />
        <span>Abonnements</span>
      </a>
    </nav>
  )
}
