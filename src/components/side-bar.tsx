import { useVault } from '../context/vault-context'
import { isDemo } from '../services/backend'
import type { Theme } from '../hooks/use-theme'
import Icon from './icon'
import ThemeSwitcher from './theme-switcher'

export default function SideBar({ active, theme, toggleTheme }: { active: string; theme: Theme; toggleTheme: () => void }) {
  const { entries, user, lock, signOut, trash } = useVault()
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

        <div className="eyebrow nav-label">Papiers</div>
        <a className={`nav-item${active === 'rubriques' || active.startsWith('c:') ? ' active' : ''}`} href="#/rubriques">
          <Icon name="file" />
          <span>Documents</span>
          <span className="count">{entries.length || ''}</span>
        </a>
        <a className={cls('importants')} href="#/importants">
          <Icon name="star" />
          <span>Importants</span>
        </a>
        <a className={cls('contacts')} href="#/contacts">
          <Icon name="users" />
          <span>Contacts</span>
        </a>

        <div className="eyebrow nav-label">Agenda</div>
        <a className={`nav-item${['a-venir', 'echeances', 'anniversaires'].includes(active) ? ' active' : ''}`} href="#/a-venir">
          <Icon name="calendar" />
          <span>À venir</span>
        </a>
        <a className={cls('sante')} href="#/sante">
          <Icon name="stethoscope" />
          <span>Santé</span>
        </a>
        <a className={cls('urgence')} href="#/urgence">
          <Icon name="sos" />
          <span>En cas d'urgence</span>
        </a>

        <div className="eyebrow nav-label">Argent</div>
        <a className={cls('finances')} href="#/finances">
          <Icon name="wallet" />
          <span>Comptes</span>
        </a>
        <a className={cls('abonnements')} href="#/abonnements">
          <Icon name="abonnements" />
          <span>Abonnements</span>
        </a>
        <a className={cls('commandes')} href="#/commandes">
          <Icon name="box" />
          <span>Commandes</span>
        </a>
      </nav>
      <div className="sidebar-foot">
        {isDemo ? <span className="pill">Mode démo</span> : <span className="muted small ellipsis">{user?.email}</span>}
        <a className={cls('corbeille')} href="#/corbeille">
          <Icon name="trash" />
          <span>Corbeille</span>
          <span className="count">{trash.length || ''}</span>
        </a>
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
