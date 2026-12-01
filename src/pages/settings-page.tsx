import { useEffect, useState, type FormEvent } from 'react'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { AUTO_LOCK_MINUTES } from '../config'
import { cacheStatus, isDemo } from '../services/backend'
import {
  bioError,
  biometricAvailable,
  biometricEnrolled,
  confirmPasskey,
  createPasskey,
  disableBiometric,
  savePasskey,
  type PendingPasskey,
} from '../services/biometric'
import * as C from '../services/crypto'
import type { Theme } from '../hooks/use-theme'
import { toast } from '../utils/toast'
import { lastTiming } from '../utils/timing'
import { balancesReminder, downloadIcs } from '../utils/ics'
import { clearKey, setStayUnlocked, stayUnlocked } from '../services/keystore'

type Step = 'idle' | 'pass' | 'create' | 'confirm'

export default function SettingsPage({ theme, toggleTheme }: { theme: Theme; toggleTheme: () => void }) {
  const { user, profile, lock, signOut } = useVault()
  const uid = user?.id ?? 'demo'
  const [supported, setSupported] = useState<boolean | null>(null)
  const [enrolled, setEnrolled] = useState(biometricEnrolled(uid))
  const [step, setStep] = useState<Step>('idle')
  const [pass, setPass] = useState('')
  const [raw, setRaw] = useState<Uint8Array<ArrayBuffer> | null>(null)
  const [pending, setPending] = useState<PendingPasskey | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [stay, setStay] = useState(stayUnlocked())

  useEffect(() => {
    biometricAvailable().then(setSupported)
  }, [])

  const reset = () => {
    setStep('idle')
    setPass('')
    setRaw(null)
    setPending(null)
    setErr('')
  }

  const done = async (p: PendingPasskey) => {
    if (!raw) throw new Error('Phrase secrète manquante.')
    await savePasskey(uid, p, raw)
    setEnrolled(true)
    reset()
    toast('Face ID activé sur cet appareil')
  }

  // Étape 1 : vérifier la phrase secrète (calcul de quelques secondes, sans Face ID)
  const checkPass = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setBusy(true)
    setErr('')
    try {
      const r = await C.deriveKeyBits(pass, profile.salt, profile.iterations)
      if (!(await C.verifyCheck(await C.importRawKey(r), profile.check_iv, profile.check_data))) throw new Error('Phrase secrète incorrecte.')
      setRaw(r)
      setPass('')
      setStep('create')
    } catch (e2) {
      setErr((e2 as Error).message)
    }
    setBusy(false)
  }

  // Étape 2 : appui → Face ID (création de la passkey)
  const create = async () => {
    setBusy(true)
    setErr('')
    try {
      const p = await createPasskey()
      if (p.prf) await done(p)
      else {
        setPending(p)
        setStep('confirm')
      }
    } catch (e2) {
      setErr(bioError(e2))
    }
    setBusy(false)
  }

  // Étape 3 (certains appareils) : appui → Face ID pour récupérer le secret
  const confirm = async () => {
    if (!pending) return
    setBusy(true)
    setErr('')
    try {
      await done(await confirmPasskey(pending))
    } catch (e2) {
      setErr(bioError(e2))
    }
    setBusy(false)
  }

  const disable = () => {
    disableBiometric(uid)
    setEnrolled(false)
    toast('Face ID désactivé sur cet appareil')
  }

  return (
    <>
      <h1 className="page-title">Réglages</h1>

      <section className="section">
        <div className="section-head">
          <h2>Déverrouillage par Face ID / Touch ID</h2>
        </div>
        <div className="tile pad stack">
          <p className="muted small">
            Déverrouille le coffre avec la biométrie de cet appareil. La clé est protégée par une passkey de ton trousseau et ne quitte
            jamais l'appareil. La phrase secrète reste toujours utilisable. À activer sur chaque appareil, et sur iPhone directement
            dans l'appli installée sur l'écran d'accueil.
          </p>

          {supported === false ? (
            <p className="warn">Cet appareil ou ce navigateur ne propose pas Face ID / Touch ID pour les sites web.</p>
          ) : enrolled ? (
            <div className="row">
              <span className="pill-ok">
                <Icon name="faceid" /> Activé sur cet appareil
              </span>
              <button className="btn" onClick={disable}>
                Désactiver
              </button>
            </div>
          ) : step === 'idle' ? (
            <button className="btn btn-primary align-start" onClick={() => setStep('pass')} disabled={supported === null}>
              <Icon name="faceid" />
              <span>Activer Face ID / Touch ID</span>
            </button>
          ) : step === 'pass' ? (
            <form className="stack" onSubmit={checkPass}>
              <label>
                Étape 1/2 — confirme ta phrase secrète
                <input type="password" autoComplete="current-password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} />
              </label>
              <div className="row">
                <button className="btn btn-primary" disabled={busy || !pass}>
                  {busy ? 'Vérification…' : 'Continuer'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={reset}>
                  Annuler
                </button>
              </div>
            </form>
          ) : (
            <div className="stack">
              <p className="small">
                <b>{step === 'create' ? 'Étape 2/2 — crée la passkey' : 'Dernière étape — confirme avec Face ID'}</b>
                <br />
                <span className="muted">
                  {step === 'create'
                    ? 'Appuie sur le bouton : Face ID ou Touch ID va te demander de créer une clé d’identification pour « Vie ».'
                    : 'La passkey est créée. Appuie encore une fois pour finaliser.'}
                </span>
              </p>
              <div className="row">
                <button className="btn btn-primary" onClick={step === 'create' ? create : confirm} disabled={busy}>
                  <Icon name="faceid" />
                  <span>{busy ? 'En attente de Face ID…' : step === 'create' ? 'Créer avec Face ID' : 'Confirmer avec Face ID'}</span>
                </button>
                <button type="button" className="btn btn-ghost" onClick={reset}>
                  Annuler
                </button>
              </div>
            </div>
          )}
          {err && <p className="error">{err}</p>}
        </div>
      </section>


      <section className="section">
        <div className="section-head">
          <h2>Apparence</h2>
        </div>
        <div className="tile pad row">
          <button className="btn" onClick={toggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            <span>{theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}</span>
          </button>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Coffre</h2>
        </div>
        <div className="tile pad stack">
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={stay}
              onChange={(e) => {
                setStayUnlocked(e.target.checked)
                setStay(e.target.checked)
                if (!e.target.checked) clearKey(uid)
                toast(e.target.checked ? 'Le coffre restera ouvert sur cet appareil' : 'Le coffre se verrouillera à nouveau')
              }}
            />
            <span>
              <b>Rester déverrouillé sur cet appareil</b>
              <br />
              <span className="muted small">
                Plus besoin de Face ID ni de phrase secrète à chaque ouverture. Le bouton « Verrouiller » referme le coffre.
              </span>
            </span>
          </label>
          {!stay && <p className="muted small">Verrouillage automatique après {AUTO_LOCK_MINUTES} minutes d'inactivité.</p>}
          <div className="row">
            <a className="btn" href="#/corbeille">
              <Icon name="trash" />
              <span>Corbeille</span>
            </a>
            <button className="btn" onClick={lock}>
              <Icon name="lock" />
              <span>Verrouiller</span>
            </button>
            {!isDemo && (
              <button className="btn" onClick={signOut}>
                <Icon name="logout" />
                <span>Se déconnecter</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Rappels dans ton calendrier</h2>
        </div>
        <div className="tile pad stack">
          <p className="muted small">Ces rappels s'ajoutent au Calendrier de ton iPhone ou de ton Mac, avec une notification.</p>
          <div className="row">
            <button className="btn" onClick={() => downloadIcs('rappel-soldes', [balancesReminder(1)])}>
              <Icon name="wallet" />
              <span>Mettre à jour mes soldes (le 1er du mois)</span>
            </button>
            <a className="btn" href="#/a-venir">
              <Icon name="calendar" />
              <span>Échéances et anniversaires</span>
            </a>
          </div>
        </div>
      </section>

      <details className="section advanced">
        <summary>Avancé</summary>
        <div className="tile pad stack">
          <a className="btn align-start" href="#/importer">
            <Icon name="upload" />
            <span>Importer des données (fichier .json)</span>
          </a>
          {(() => {
            const c = cacheStatus()
            return (
              <p className="muted small">
                Données gardées sur cet appareil (chiffrées) :{' '}
                {!c
                  ? 'pas encore enregistrées'
                  : c.ok
                    ? `${c.sizeKb} Ko, mises à jour le ${new Date(c.at).toLocaleString('fr-FR')}`
                    : `échec de l'enregistrement (${c.error ?? 'erreur inconnue'})`}
              </p>
            )
          })()}
        </div>
      {(() => {
        const t = lastTiming()
        if (!t) return null
        const entries = Object.entries(t.marks).sort((a, b) => a[1] - b[1])
        return (
          <section>
            <div className="section-head">
              <h2>Dernier déverrouillage</h2>
              <span className="muted small">{new Date(t.at).toLocaleString('fr-FR')}</span>
            </div>
            <dl className="tile fields">
              {entries.map(([k, v], i) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>
                    {(v / 1000).toFixed(1)} s{i > 0 ? ` (+${((v - entries[i - 1][1]) / 1000).toFixed(1)} s)` : ''}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )
      })()}
      </details>
    </>
  )
}
