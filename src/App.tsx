import './scss/style.scss'

import { useEffect, useState } from 'react'
import Icon from './components/icon'
import SideBar from './components/side-bar'
import TabBar from './components/tab-bar'
import QuickAdd from './components/quick-add'
import Toaster from './components/toaster'
import { useVault } from './context/vault-context'
import { isCategory } from './data/categories'
import { useHashRoute } from './hooks/use-hash-route'
import { useTheme, type Theme } from './hooks/use-theme'
import CategoriesPage from './pages/categories-page'
import CategoryPage from './pages/category-page'
import DeadlinesPage from './pages/deadlines-page'
import EditorPage from './pages/editor-page'
import EntryPage from './pages/entry-page'
import { ErrorPage, LoadingPage, LoginPage, UnlockPage } from './pages/gate-page'
import HomePage from './pages/home-page'
import SearchPage from './pages/search-page'
import SubscriptionsPage from './pages/subscriptions-page'
import AgendaPage from './pages/agenda-page'
import BirthdaysPage from './pages/birthdays-page'
import ImportPage from './pages/import-page'
import ContactsPage from './pages/contacts-page'
import HealthPage from './pages/health-page'
import SettingsPage from './pages/settings-page'
import OrdersPage from './pages/orders-page'
import FinancesPage from './pages/finances-page'
import AccountPage from './pages/account-page'
import PinnedPage from './pages/pinned-page'

function Main({ theme, toggle }: { theme: Theme; toggle: () => void }) {
  const { lock } = useVault()
  const [adding, setAdding] = useState(false)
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
  } else if (section === 'echeances') {
    page = <DeadlinesPage />
    active = 'echeances'
  } else if (section === 'a-venir') {
    page = <AgendaPage />
    active = 'a-venir'
  } else if (section === 'anniversaires') {
    page = <BirthdaysPage />
    active = 'anniversaires'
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

  return (
    <div className="shell">
      <SideBar active={active} theme={theme} toggleTheme={toggle} />
      <main className="main">
        <header className="topbar">
          {active !== 'home' && (
            <a className="btn icon-btn only-mobile" href="#/" aria-label="Accueil">
              <Icon name="home" />
            </a>
          )}
          <label className="search">
            <Icon name="search" />
            <input type="search" placeholder="Rechercher une fiche, un document…" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button className="btn btn-primary hide-mobile" onClick={() => setAdding(true)}>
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
      <TabBar active={active} onAdd={() => setAdding(true)} />
      {adding && <QuickAdd onClose={() => setAdding(false)} />}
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
