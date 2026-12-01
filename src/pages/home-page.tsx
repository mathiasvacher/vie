import AgendaList from '../components/agenda-list'
import EmptyState from '../components/empty-state'
import { EntryList } from '../components/entry-card'
import BirthdayWidget from '../components/home/birthday-widget'
import HomeTiles from '../components/home/home-tiles'
import TodayWidget from '../components/home/today-widget'
import TodoWidget from '../components/home/todo-widget'
import PinnedWidget from '../components/pinned/pinned-widget'
import SubsTile from '../components/subscriptions/subs-tile'
import { useVault } from '../context/vault-context'
import { buildAgenda } from '../utils/agenda'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir'
}

export default function HomePage() {
  const { entries, birthdays, subs, health } = useVault()
  const soon = buildAgenda(entries, birthdays, subs, 60, health)
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <>
      <span className="eyebrow">{today}</span>
      <h1 className="page-title">{greeting()} Mathias</h1>

      <div className="section">
        <TodayWidget />
      </div>

      <div className="section">
        <PinnedWidget />
      </div>

      <section className="section">
        <HomeTiles />
      </section>

      <div className="widget-row section">
        <SubsTile />
        <BirthdayWidget />
        <TodoWidget />
      </div>

      <section className="section">
        <div className="section-head">
          <h2>À venir</h2>
          <a href="#/a-venir" className="link">
            Tout voir
          </a>
        </div>
        {soon.length ? <AgendaList items={soon.slice(0, 5)} /> : <p className="muted tile pad">Rien de prévu dans les 60 prochains jours.</p>}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Modifiées récemment</h2>
          <a href="#/rubriques" className="link">
            Tous les documents
          </a>
        </div>
        {entries.length ? <EntryList entries={entries.slice(0, 5)} /> : <EmptyState text="Ton coffre est vide pour l'instant." />}
      </section>
    </>
  )
}
