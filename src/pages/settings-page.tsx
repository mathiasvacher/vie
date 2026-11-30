import { useEffect, useState, type FormEvent } from 'react'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { AUTO_LOCK_MINUTES } from '../config'
import { isDemo } from '../services/backend'
import { biometricAvailable, biometricEnrolled, disableBiometric, enrollBiometric } from '../services/biometric'
import * as C from '../services/crypto'
import { toast } from '../utils/toast'

export default function SettingsPage() {
  const { user, profile, lock, signOut } = useVault()
  const uid = user?.id ?? 'demo'
  const [supported, setSupported] = useState<boolean | null>(null)
  const [enrolled, setEnrolled] = useState(biometricEnrolled(uid))
  const [asking, setAsking] = useState(false)
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    biometricAvailable().then(setSupported)
  }, [])

  const enable = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setBusy(true)
    setErr('')
    try {
      // On revérifie la phrase secrète avant de la confier à Face ID
      const raw = await C.deriveKeyBits(pass, profile.salt, profile.iterations)
      const k = await C.importRawKey(raw)
      if (!(await C.verifyCheck(k, profile.check_iv, profile.check_data))) throw new Error('Phrase secrète incorrecte.')
      await enrollBiometric(uid, raw)
      setEnrolled(true)
      setAsking(false)
      setPass('')
      toast('Face ID activé sur cet appareil')
    } catch (e2) {
      const m = (e2 as Error).message
      setErr(m.includes('NotAllowed') || m.includes('not allowed') ? 'Activation annulée.' : m)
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
            Déverrouille le coffre avec la biométrie de cet appareil. La clé est protégée par une passkey stockée dans ton trousseau
            et ne quitte jamais l'appareil. La phrase secrète reste toujours utilisable. À activer sur chaque appareil (iPhone, Mac).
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
          ) : asking ? (
            <form className="stack" onSubmit={enable}>
              <label>
                Confirme ta phrase secrète
                <input type="password" autoComplete="current-password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} />
              </label>
              {err && <p className="error">{err}</p>}
              <div className="row">
                <button className="btn btn-primary" disabled={busy || !pass}>
                  {busy ? 'Activation…' : 'Activer Face ID'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setAsking(false)}>
                  Annuler
                </button>
              </div>
            </form>
          ) : (
            <button className="btn btn-primary align-start" onClick={() => setAsking(true)} disabled={supported === null}>
              <Icon name="faceid" />
              <span>Activer Face ID / Touch ID</span>
            </button>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Coffre</h2>
        </div>
        <div className="tile pad stack">
          <p className="muted small">Verrouillage automatique après {AUTO_LOCK_MINUTES} minutes d'inactivité.</p>
          <div className="row">
            <a className="btn" href="#/importer">
              <Icon name="upload" />
              <span>Importer des données</span>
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
    </>
  )
}
