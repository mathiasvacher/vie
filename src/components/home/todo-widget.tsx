import { useVault } from '../../context/vault-context'
import { daysUntil } from '../../utils/format'
import { normalize } from '../../utils/search'
import Icon from '../icon'

interface Todo {
  label: string
  href: string
  done: boolean
}

/** Widget « À compléter » : ce qui manque dans le coffre, avec une jauge */
export default function TodoWidget() {
  const { entries, health, contacts, subs, orders } = useVault()
  const has = (re: RegExp, texts: string[]) => texts.some((t) => re.test(normalize(t)))
  const passport = entries.find((e) => /passeport/i.test(e.title))
  const info = (title: string) => health.find((h) => h.kind === 'info' && normalize(h.title) === normalize(title))
  const late = entries.filter((e) => e.expires && daysUntil(e.expires) < 0)
  const toReturn = orders.filter((o) => o.status === 'to_return')

  const todos: Todo[] = [
    { label: "Date d'expiration du passeport", href: passport ? `#/modifier/${passport.id}` : '#/nouveau/identite', done: !!passport?.expires },
    { label: 'Groupe sanguin', href: '#/sante', done: !!info('Groupe sanguin')?.value },
    { label: 'Allergies', href: '#/sante', done: !!info('Allergies')?.value },
    {
      label: 'Assurance habitation (obligatoire pour le bail)',
      href: '#/nouveau/logement',
      done: has(/habitation/, [...entries.map((e) => `${e.title} ${e.tags.join(' ')}`), ...subs.map((s) => s.name)]),
    },
    { label: 'Contact de ton dentiste', href: '#/contacts', done: has(/dentist/, contacts.map((c) => `${c.name} ${c.role}`)) },
    { label: 'Échéances dépassées traitées', href: '#/echeances', done: late.length === 0 },
    { label: 'Colis à renvoyer envoyés', href: '#/commandes', done: toReturn.length === 0 },
  ]
  const done = todos.filter((t) => t.done).length
  const pct = Math.round((done / todos.length) * 100)
  const left = todos.filter((t) => !t.done)

  return (
    <section className="tile widget todo-widget">
      <div className="widget-head">
        <span className="eyebrow">Ton coffre est complet à {pct} %</span>
        <span className="muted small">
          {done}/{todos.length}
        </span>
      </div>
      <div className="progress">
        <i style={{ width: `${pct}%` }} />
      </div>
      {left.length ? (
        <div className="todo-list">
          {left.slice(0, 4).map((t) => (
            <a key={t.label} href={t.href} className="todo-item">
              <span className="todo-dot" />
              <span>{t.label}</span>
              <Icon name="back" size={14} />
            </a>
          ))}
        </div>
      ) : (
        <p className="small">Tout est à jour 👌</p>
      )}
    </section>
  )
}
