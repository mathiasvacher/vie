import './scss/style.scss'

import { useEffect, useState } from 'react'
import Icon from './components/icon'
import SideBar from './components/side-bar'
import TabBar from './components/tab-bar'
import QuickAdd, { type Step as AddStep } from './components/quick-add'
import { go } from './hooks/use-hash-route'
import Toaster from './components/toaster'
import { useVault } from './context/vault-context'
import { isCategory } from './data/categories'
import { useHashRoute } from './hooks/use-hash-route'
import { useTheme, type Theme } from './hooks/use-theme'
import CategoriesPage from './pages/categories-page'
import CategoryPage from './pages/category-page'
import EditorPage from './pages/editor-page'
import EntryPage from './pages/entry-page'
import { ErrorPage, LoadingPage, LoginPage, UnlockPage } from './pages/gate-page'
import HomePage from './pages/home-page'
import SearchPage from './pages/search-page'
import SubscriptionsPage from './pages/subscriptions-page'
import AgendaPage from './pages/agenda-page'
import ImportPage from './pages/import-page'
import ContactsPage from './pages/contacts-page'
import HealthPage from './pages/health-page'
import SettingsPage from './pages/settings-page'
import OrdersPage from './pages/orders-page'
import FinancesPage from './pages/finances-page'
import AccountPage from './pages/account-page'
import PinnedPage from './pages/pinned-page'
import TrashPage from './pages/trash-page'
import EmergencyPage from './pages/emergency-page'

function Main({ theme, toggle }: { theme: Theme; toggle: () => void }) {
  const { lock, accounts } = useVault()
  const [adding, setAdding] = useState<AddStep | null>(null)
  const parts = useHashRoute()
  const [query, setQuery] = useState('')
  const [section, arg] = parts

  // Changer de page efface la recherche
  useEffect(() => setQuery(''), [parts])

  let page: React.ReactNode
  let active = ''
  if (query.trim()) {
    page = <SearchPage query={query} />
    active = 'search'
  } else if (section === 'rubriques') {
    page = <CategoriesPage />
    active = 'rubriques'
  } else if (section === 'a-venir' || section === 'anniversaires' || section === 'echeances') {
    // Échéances et Anniversaires sont des onglets de « À venir »
    const slug = section === 'a-venir' ? (arg ?? '') : section
    page = <AgendaPage key={slug} slug={slug} />
    active = slug === 'anniversaires' ? 'anniversaires' : slug === 'echeances' ? 'echeances' : 'a-venir'
  } else if (section === 'urgence') {
    page = <EmergencyPage />
    active = 'urgence'
  } else if (section === 'corbeille') {
    page = <TrashPage />
    active = 'corbeille'
  } else if (section === 'importants') {
    page = <PinnedPage />
    active = 'importants'
  } else if (section === 'finances' && arg) {
    page = <AccountPage key={arg} id={arg} />
    active = 'finances'
  } else if (section === 'finances') {
    page = <FinancesPage />
    active = 'finances'
  } else if (section === 'commandes') {
    page = <OrdersPage />
    active = 'commandes'
  } else if (section === 'contacts') {
    page = <ContactsPage />
    active = 'contacts'
  } else if (section === 'sante') {
    page = <HealthPage />
    active = 'sante'
  } else if (section === 'reglages') {
    page = <SettingsPage theme={theme} toggleTheme={toggle} />
    active = 'reglages'
  } else if (section === 'importer') {
    page = <ImportPage />
    active = 'importer'
  } else if (section === 'abonnements') {
    page = <SubscriptionsPage />
    active = 'abonnements'
  } else if (section === 'c' && isCategory(arg)) {
    page = <CategoryPage key={arg} cat={arg} />
    active = 'c:' + arg
  } else if (section === 'e' && arg) {
    page = <EntryPage key={arg} id={arg} />
  } else if (section === 'nouveau') {
    page = <EditorPage key={'new' + (arg ?? '')} presetCat={arg} />
    active = 'new'
  } else if (section === 'modifier' && arg) {
    page = <EditorPage key={'edit' + arg} id={arg} />
  } else {
    page = <HomePage />
    active = 'home'
  }

  /** Le + s'adapte à la page : formulaire direct, ou menu complet sur l'accueil */
  const add = () => {
    if (active.startsWith('c:')) return go(`/nouveau/${active.slice(2)}`)
    const byPage: Record<string, AddStep> = {
      commandes: { k: 'order' },
      finances: accounts.length ? { k: 'balances' } : { k: 'account' },
      abonnements: { k: 'sub' },
      anniversaires: { k: 'birthday' },
      contacts: { k: 'contact' },
      sante: { k: 'health', kind: 'appointment' },
      rubriques: 'docs',
    }
    setAdding(byPage[active] ?? 'menu')
  }

  return (
    <div className="shell">
      <SideBar active={active} theme={theme} toggleTheme={toggle} />
      <main className="main">
        <header className="topbar">
          <a className={`btn icon-btn only-mobile home-btn${active === 'home' ? ' on' : ''}`} href="#/" aria-label="Accueil">
            <Icon name="home" />
          </a>
          <label className="search">
            <Icon name="search" />
            <input type="search" placeholder="Rechercher…" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button className="btn btn-primary hide-mobile" onClick={add}>
            <Icon name="plus" />
            <span>Ajouter</span>
          </button>
          <a className="btn icon-btn only-mobile" href="#/reglages" aria-label="Réglages">
            <Icon name="settings" />
          </a>
          <button className="btn icon-btn only-mobile" onClick={lock} aria-label="Verrouiller">
            <Icon name="lock" />
          </button>
        </header>
        <div className="view">{page}</div>
      </main>
      <TabBar active={active} onAdd={add} />
      {adding && <QuickAdd initial={adding} onClose={() => setAdding(null)} />}
    </div>
  )
}

export default function App() {
  const { phase, error } = useVault()
  const { theme, toggle } = useTheme()
  return (
    <>
      {phase === 'loading' && <LoadingPage />}
      {phase === 'error' && <ErrorPage message={error} />}
      {phase === 'login' && <LoginPage />}
      {phase === 'unlock' && <UnlockPage />}
      {phase === 'ready' && <Main theme={theme} toggle={toggle} />}
      <Toaster />
    </>
  )
}
