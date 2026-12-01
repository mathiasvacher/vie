import CopyButton from '../components/copy-button'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { daysUntil } from '../utils/format'
import { normalize } from '../utils/search'

const tel = (p: string) => 'tel:' + p.replace(/[^\d+]/g, '')

const NUMBERS = [
  { n: '15', label: 'SAMU — urgence médicale' },
  { n: '18', label: 'Pompiers' },
  { n: '17', label: 'Police' },
  { n: '112', label: 'Urgences (Europe)' },
]

/** Fiche « En cas d'urgence » : l'essentiel médical et les personnes à prévenir */
export default function EmergencyPage() {
  const { health, contacts, birthdays } = useVault()
  const me = birthdays.find((b) => b.name === 'Moi')
  const born = me ? new Date(me.year ?? 2000, me.month - 1, me.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(me.year ? { year: 'numeric' } : {}) }) : null
  const info = (title: string) => health.find((h) => h.kind === 'info' && normalize(h.title) === normalize(title))?.value || ''
  const treatments = health.filter((h) => h.kind === 'treatment' && (!h.next || daysUntil(h.next) >= 0))
  const people = contacts.filter((c) => c.group === 'Urgence')
  const doctor = contacts.find((c) => /medecin traitant/.test(normalize(c.role)))

  const rows: [string, string][] = [
    ['Groupe sanguin', info('Groupe sanguin')],
    ['Allergies', info('Allergies')],
    ['Traitements en cours', treatments.map((t) => [t.title, t.value].filter(Boolean).join(' — ')).join(', ') || 'Aucun'],
    ['Médecin traitant', info('Médecin traitant') || (doctor ? `${doctor.name} ${doctor.phones[0] ?? ''}` : '')],
    ['Mutuelle', info('Mutuelle')],
    ['N° de sécurité sociale', info('N° de sécurité sociale')],
  ]

  return (
    <>
      <div className="emergency-head">
        <Icon name="sos" size={28} />
        <div>
          <h1 className="page-title">En cas d'urgence</h1>
          {born && <p className="muted">Né le {born}</p>}
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Infos médicales</h2>
          <a className="link small" href="#/sante">
            Modifier
          </a>
        </div>
        <dl className="tile fields emergency-fields">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                <span>{v || <span className="muted">À compléter</span>}</span>
                {v && <CopyButton value={v} label={k} />}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Personnes à prévenir</h2>
          <a className="link small" href="#/contacts">
            Modifier
          </a>
        </div>
        {people.length ? (
          <div className="list">
            {people.map((c) => (
              <div key={c.id} className="tile emergency-person">
                <span className="entry-main">
                  <b>{c.name}</b>
                  <span className="muted small">{c.role}</span>
                </span>
                {c.phones[0] ? (
                  <a className="btn btn-primary" href={tel(c.phones[0])}>
                    <Icon name="phone" />
                    <span>Appeler</span>
                  </a>
                ) : (
                  <span className="muted small">Pas de numéro</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="muted tile pad">Ajoute des contacts dans le groupe « Urgence ».</p>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Numéros d'urgence</h2>
        </div>
        <div className="emergency-numbers">
          {NUMBERS.map((x) => (
            <a key={x.n} className="tile emergency-number" href={tel(x.n)}>
              <b>{x.n}</b>
              <span className="muted small">{x.label}</span>
            </a>
          ))}
        </div>
      </section>

      <p className="muted small section">
        Astuce : renseigne aussi ta <b>Fiche médicale</b> dans l'app Santé d'Apple (groupe sanguin, allergies, contacts d'urgence). Les
        secours peuvent la consulter depuis l'écran verrouillé de ton iPhone, sans le déverrouiller.
      </p>
    </>
  )
}
