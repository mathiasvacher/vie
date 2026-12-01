import { useEffect, useState } from 'react'
import { useVault } from '../context/vault-context'
import { CATEGORIES } from '../data/categories'
import type { IconName } from '../data/icons'
import { go } from '../hooks/use-hash-route'
import type { HealthKind } from '../types'
import BirthdaySheet from './birthday-sheet'
import CatIcon from './cat-icon'
import ContactSheet from './contact-sheet'
import AccountSheet from './finance/account-sheet'
import BalancesSheet from './finance/balances-sheet'
import HealthSheet from './health-sheet'
import Icon from './icon'
import OrderSheet from './order-sheet'
import SubSheet from './subscriptions/sub-sheet'

type Form =
  | { k: 'order' }
  | { k: 'sub' }
  | { k: 'birthday' }
  | { k: 'contact' }
  | { k: 'health'; kind: HealthKind }
  | { k: 'account' }
  | { k: 'balances' }

export type Step = 'menu' | 'docs' | Form

interface Choice {
  label: string
  hint: string
  icon: IconName
  color: string
  /** page sur laquelle on arrive (pour voir le résultat) */
  page: string
  form: Form | 'docs'
  ok?: boolean
}

/** Menu « Ajouter » : choix du type d'élément, puis le formulaire adapté */
export default function QuickAdd({ onClose, initial = 'menu' }: { onClose: () => void; initial?: Step }) {
  const v = useVault()
  const [step, setStep] = useState<Step>(initial)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (step === 'menu' ? onClose() : setStep('menu'))
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, onClose])

  const choices: Choice[] = [
    { label: 'Document', hint: 'Papier, infos et fichiers', icon: 'file', color: '#2f6f5e', page: '', form: 'docs' },
    { label: 'Mise à jour des soldes', hint: 'Tous tes comptes d’un coup', icon: 'wallet', color: '#2f7d5b', page: '#/finances', form: { k: 'balances' }, ok: v.accountsAvailable && v.accounts.length > 0 },
    { label: 'Commande', hint: 'Colis, retour, remboursement', icon: 'box', color: '#3d7fa6', page: '#/commandes', form: { k: 'order' }, ok: v.ordersAvailable },
    { label: 'Rendez-vous médical', hint: 'Date, heure, praticien', icon: 'stethoscope', color: '#c8513f', page: '#/sante', form: { k: 'health', kind: 'appointment' }, ok: v.healthAvailable },
    { label: 'Abonnement', hint: 'Prélèvement récurrent', icon: 'abonnements', color: '#7c6cf2', page: '#/abonnements', form: { k: 'sub' }, ok: v.subsAvailable },
    { label: 'Anniversaire', hint: 'Nom et date', icon: 'cake', color: '#d9467a', page: '#/anniversaires', form: { k: 'birthday' }, ok: v.birthdaysAvailable },
    { label: 'Contact', hint: 'Téléphone, email, adresse', icon: 'users', color: '#4a6fa5', page: '#/contacts', form: { k: 'contact' }, ok: v.contactsAvailable },
    { label: 'Compte bancaire', hint: 'Livret, appli, placement', icon: 'wallet', color: '#b9772b', page: '#/finances', form: { k: 'account' }, ok: v.accountsAvailable },
    { label: 'Vaccin', hint: 'Injection et prochain rappel', icon: 'stethoscope', color: '#c8513f', page: '#/sante', form: { k: 'health', kind: 'vaccine' }, ok: v.healthAvailable },
    { label: 'Traitement', hint: 'Médicament, posologie', icon: 'stethoscope', color: '#c8513f', page: '#/sante', form: { k: 'health', kind: 'treatment' }, ok: v.healthAvailable },
  ]

  const pick = (c: Choice) => {
    if (c.form === 'docs') return setStep('docs')
    if (c.page && location.hash !== c.page) go(c.page.slice(1))
    setStep(c.form)
  }

  if (step === 'menu' || step === 'docs')
    return (
      <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="sheet quick-add" role="dialog" aria-modal="true" aria-label="Ajouter">
          <div className="grab" />
          {step === 'menu' ? (
            <>
              <h3>Ajouter…</h3>
              <div className="qa-grid">
                {choices
                  .filter((c) => c.ok !== false)
                  .map((c) => (
                    <button key={c.label} className="tile qa-item" onClick={() => pick(c)} style={{ '--cat': c.color } as React.CSSProperties}>
                      <span className="cat-icon">
                        <Icon name={c.icon} />
                      </span>
                      <b>{c.label}</b>
                      <span className="muted small">{c.hint}</span>
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <>
              <div className="qa-head">
                <button className="btn btn-ghost icon-btn" onClick={() => setStep('menu')} aria-label="Retour">
                  <Icon name="back" />
                </button>
                <h3>Document — dans quelle rubrique ?</h3>
              </div>
              <div className="qa-grid cats">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    className="tile qa-item"
                    style={{ '--cat': c.color } as React.CSSProperties}
                    onClick={() => {
                      onClose()
                      go(`/nouveau/${c.id}`)
                    }}
                  >
                    <CatIcon id={c.id} />
                    <b>{c.label}</b>
                  </button>
                ))}
              </div>
            </>
          )}
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
        </div>
      </div>
    )

  // Formulaire adapté : il se ferme seul après l'enregistrement
  switch (step.k) {
    case 'order':
      return <OrderSheet order={null} onClose={onClose} />
    case 'sub':
      return <SubSheet sub={null} onClose={onClose} />
    case 'birthday':
      return <BirthdaySheet birthday={null} onClose={onClose} />
    case 'contact':
      return <ContactSheet contact={null} onClose={onClose} />
    case 'health':
      return <HealthSheet item={null} kind={step.kind} onClose={onClose} />
    case 'account':
      return <AccountSheet account={null} onClose={onClose} />
    case 'balances':
      return <BalancesSheet onClose={onClose} />
  }
}
