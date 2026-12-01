import { useVault } from '../../context/vault-context'
import { daysUntil } from '../../utils/format'
import { totalSeries } from '../../utils/finance'
import { normalize } from '../../utils/search'
import Icon from '../icon'

interface Todo {
  label: string
  href: string
  done: boolean
}

/** Widget « À faire » : ce qui manque ou ce qu'il faut mettre à jour */
export default function TodoWidget() {
  const { entries, health, contacts, subs, orders, accounts } = useVault()
  const has = (re: RegExp, texts: string[]) => texts.some((t) => re.test(normalize(t)))
  const passport = entries.find((e) => /passeport/i.test(e.title))
  const info = (title: string) => health.find((h) => h.kind === 'info' && normalize(h.title) === normalize(title))
  const late = entries.filter((e) => e.expires && daysUntil(e.expires) < 0)
  const toReturn = orders.filter((o) => o.status === 'to_return')
  const series = totalSeries(accounts)
  const lastBalance = series.length ? series[series.length - 1].date : null
  const sinceBalance = lastBalance ? -daysUntil(lastBalance) : null

  const todos: Todo[] = [
    ...(accounts.length
      ? [
          {
            label: sinceBalance !== null && sinceBalance > 0 ? `Mettre à jour tes soldes (dernier relevé il y a ${sinceBalance} j)` : 'Mettre à jour tes soldes',
            href: '#/finances',
            done: sinceBalance !== null && sinceBalance < 31,
          },
        ]
      : []),
    { label: `Renvoyer ${toReturn.length} colis`, href: '#/commandes', done: toReturn.length === 0 },
    { label: `${late.length} échéance${late.length > 1 ? 's' : ''} dépassée${late.length > 1 ? 's' : ''}`, href: '#/echeances', done: late.length === 0 },
    { label: "Date d'expiration du passeport", href: passport ? `#/modifier/${passport.id}` : '#/nouveau/identite', done: !!passport?.expires },
    { label: 'Ton groupe sanguin', href: '#/sante', done: !!info('Groupe sanguin')?.value },
    { label: 'Tes allergies', href: '#/sante', done: !!info('Allergies')?.value },
    {
      label: 'Ton assurance habitation',
      href: '#/nouveau/logement',
      done: has(/habitation/, [...entries.map((e) => `${e.title} ${e.tags.join(' ')}`), ...subs.map((s) => s.name)]),
    },
    { label: 'Le contact de ton dentiste', href: '#/contacts', done: has(/dentist/, contacts.map((c) => `${c.name} ${c.role}`)) },
  ]
  const left = todos.filter((t) => !t.done)

  return (
    <section className="tile widget todo-widget">
      <div className="widget-head">
        <span className="eyebrow">À faire</span>
        <span className="muted small">{left.length ? `${left.length} chose${left.length > 1 ? 's' : ''}` : ''}</span>
      </div>
      {left.length ? (
        <div className="todo-list">
          {left.map((t) => (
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
