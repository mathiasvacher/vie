import HomeTiles from '../components/home/home-tiles'
import TodayWidget from '../components/home/today-widget'
import TodoWidget from '../components/home/todo-widget'
import PinnedWidget from '../components/pinned/pinned-widget'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir'
}

/** Accueil : 4 blocs — aujourd'hui, documents importants, mes espaces, à faire */
export default function HomePage() {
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

      <div className="section">
        <TodoWidget />
      </div>
    </>
  )
}
