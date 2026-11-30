import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { bioError, biometricEnrolled, unlockBiometric } from '../services/biometric'
import { mark } from '../utils/timing'
import { useVault } from '../context/vault-context'
import { isDemo } from '../services/backend'

function Gate({ children }: { children: ReactNode }) {
  return (
    <div className="gate">
      <div className="gate-card">
        <div className="brand brand-lg">
          <span className="brand-mark">V</span>
          <span>Vie</span>
        </div>
        {isDemo && <p className="demo-note">Mode démo : les données restent dans ce navigateur.</p>}
        {children}
      </div>
    </div>
  )
}

export function LoadingPage() {
  return (
    <div className="gate">
      <p className="muted">Chargement…</p>
    </div>
  )
}

export function ErrorPage({ message }: { message: string }) {
  return (
    <Gate>
      <p className="error">{message}</p>
      <button className="btn" onClick={() => location.reload()}>
        Réessayer
      </button>
    </Gate>
  )
}

export function LoginPage() {
  const { signIn } = useVault()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setErr('')
    try {
      await signIn(String(f.get('email')).trim(), String(f.get('password')))
    } catch (e2) {
      setErr((e2 as Error).message)
      setBusy(false)
    }
  }

  return (
    <Gate>
      <h1>Connexion</h1>
      <form className="stack" onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Mot de passe
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {err && <p className="error">{err}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </Gate>
  )
}

export function UnlockPage() {
  const { profile, unlock, unlockWithRawKey, unlockWithStoredKey, signOut, user } = useVault()
  const creating = !profile
  const uid = user?.id ?? 'demo'
  const bio = !creating && biometricEnrolled(uid)

  const faceId = async (auto = false) => {
    setBusy(true)
    setErr('')
    try {
      mark('Face ID demandé')
      const raw = await unlockBiometric(uid)
      mark('Face ID validé')
      await unlockWithRawKey(raw)
    } catch (e2) {
      // Lancement automatique refusé par le navigateur : on attend simplement un appui
      if (!(auto && (e2 as Error)?.name === 'NotAllowedError')) setErr(bioError(e2) + ' Tu peux aussi utiliser ta phrase secrète.')
      setBusy(false)
    }
  }

  // À l'ouverture : clé gardée sur l'appareil, sinon Face ID automatique
  const autoTried = useRef(false)
  useEffect(() => {
    if (creating || autoTried.current) return
    autoTried.current = true
    ;(async () => {
      try {
        if (await unlockWithStoredKey()) return
      } catch (e) {
        console.warn('Clé gardée inutilisable', e)
      }
      if (bio && document.visibilityState === 'visible') faceId(true)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bio, creating])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const p1 = String(f.get('p1'))
    if (creating && p1 !== String(f.get('p2'))) return setErr('Les deux phrases ne correspondent pas.')
    setBusy(true)
    setErr('')
    try {
      await unlock(p1)
    } catch (e2) {
      console.error(e2)
      setErr((e2 as Error).message || 'Erreur')
      setBusy(false)
    }
  }

  return (
    <Gate>
      {creating ? (
        <>
          <h1>Crée ta phrase secrète</h1>
          <p className="muted">
            Elle chiffre tout le contenu du coffre sur ton appareil, avant l'envoi. Personne d'autre ne peut le lire, pas même
            l'hébergeur.
          </p>
          <p className="warn">
            <strong>Elle n'est récupérable par personne.</strong> Si tu l'oublies, tes données sont perdues. Note-la dans ton
            gestionnaire de mots de passe.
          </p>
        </>
      ) : (
        <h1>Déverrouiller</h1>
      )}
      {bio && (
        <button className="btn btn-primary" onClick={() => faceId()} disabled={busy}>
          Déverrouiller avec Face ID / Touch ID
        </button>
      )}
      <form className="stack" onSubmit={submit}>
        <label>
          Phrase secrète
          <input name="p1" type="password" minLength={creating ? 10 : undefined} autoComplete={creating ? 'new-password' : 'current-password'} required autoFocus={!bio} />
        </label>
        {creating && (
          <label>
            Confirmation
            <input name="p2" type="password" minLength={10} autoComplete="new-password" required />
          </label>
        )}
        {err && <p className="error">{err}</p>}
        <button className={bio ? 'btn' : 'btn btn-primary'} type="submit" disabled={busy}>
          {busy ? (creating ? 'Création…' : 'Déverrouillage…') : creating ? 'Créer mon coffre' : 'Déverrouiller'}
        </button>
      </form>
      {!creating && !isDemo && (
        <button className="btn btn-ghost" onClick={signOut}>
          Se déconnecter
        </button>
      )}
    </Gate>
  )
}
