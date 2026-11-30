import { CATEGORIES } from '../data/categories'
import { useVault } from '../context/vault-context'
import { isDemo } from '../services/backend'
import type { Theme } from '../hooks/use-theme'
import Icon from './icon'
import ThemeSwitcher from './theme-switcher'

export default function SideBar({ active, theme, toggleTheme }: { active: string; theme: Theme; toggleTheme: () => void }) {
  const { entries, user, lock, signOut } = useVault()
  const counts: Record<string, number> = {}
  for (const e of entries) counts[e.category] = (counts[e.category] ?? 0) + 1
  const cls = (key: string) => `nav-item${active === key ? ' active' : ''}`

  return (
    <aside className="sidebar">
      <a className="brand" href="#/">
        <span className="brand-mark">V</span>
        <span>Vie</span>
      </a>
      <nav className="nav">
        <a className={cls('home')} href="#/">
          <Icon name="home" />
          <span>Accueil</span>
        </a>
        <a className={cls('a-venir')} href="#/a-venir">
          <Icon name="calendar" />
          <span>À venir</span>
        </a>
        <a className={cls('anniversaires')} href="#/anniversaires">
          <Icon name="cake" />
          <span>Anniversaires</span>
        </a>
        <a className={cls('commandes')} href="#/commandes">
          <Icon name="box" />
          <span>Commandes</span>
        </a>
        <a className={cls('sante')} href="#/sante">
          <Icon name="stethoscope" />
          <span>Suivi médical</span>
        </a>
        <a className={cls('contacts')} href="#/contacts">
          <Icon name="users" />
          <span>Contacts utiles</span>
        </a>
        <a className={cls('echeances')} href="#/echeances">
          <Icon name="clock" />
          <span>Échéances</span>
        </a>
        <a className={cls('abonnements')} href="#/abonnements">
          <Icon name="abonnements" />
          <span>Abonnements</span>
        </a>
        <div className="eyebrow nav-label">Rubriques</div>
        {CATEGORIES.map((c) => (
          <a key={c.id} className={cls('c:' + c.id)} href={`#/c/${c.id}`} style={{ '--cat': c.color } as React.CSSProperties}>
            <span className="nav-icon">
              <Icon name={c.id} />
            </span>
            <span>{c.label}</span>
            <span className="count">{counts[c.id] || ''}</span>
          </a>
        ))}
      </nav>
      <div className="sidebar-foot">
        {isDemo ? <span className="pill">Mode démo</span> : <span className="muted small ellipsis">{user?.email}</span>}
        <a className={cls('reglages')} href="#/reglages">
          <Icon name="settings" />
          <span>Réglages</span>
        </a>
        <ThemeSwitcher theme={theme} toggle={toggleTheme} />
        <button className="nav-item" onClick={lock}>
          <Icon name="lock" />
          <span>Verrouiller</span>
        </button>
        {!isDemo && (
          <button className="nav-item" onClick={signOut}>
            <Icon name="logout" />
            <span>Se déconnecter</span>
          </button>
        )}
      </div>
    </aside>
  )
}
