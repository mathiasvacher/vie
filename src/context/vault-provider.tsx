import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AUTO_LOCK_MINUTES } from '../config'
import { createBackend, type Backend } from '../services/backend'
import * as C from '../services/crypto'
import type { EncryptedRow, Entry, EntryPayload, StoredFile, Subscription, SubscriptionPayload, VaultProfile, VaultUser } from '../types'
import { VaultContext, type Phase, type SaveInput, type Vault } from './vault-context'

const byUpdated = (a: { updated_at: string }, b: { updated_at: string }) => (b.updated_at || '').localeCompare(a.updated_at || '')

async function decryptAll<T>(k: CryptoKey, rows: EncryptedRow[]) {
  const out: (T & { id: string; created_at: string; updated_at: string })[] = []
  for (const r of rows) {
    try {
      const d = await C.decryptJSON<T>(k, r)
      out.push({ ...d, id: r.id, created_at: r.created_at, updated_at: r.updated_at })
    } catch {
      console.warn('Ligne illisible', r.id)
    }
  }
  return out
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('loading')
  const [error, setError] = useState('')
  const [backend, setBackend] = useState<Backend | null>(null)
  const [user, setUser] = useState<VaultUser | null>(null)
  const [profile, setProfile] = useState<VaultProfile | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [subs, setSubs] = useState<Subscription[]>([])
  const [subsAvailable, setSubsAvailable] = useState(true)
  const keyRef = useRef<CryptoKey | null>(null)

  const afterLogin = useCallback(async (b: Backend) => {
    try {
      setProfile(await b.getProfile())
      setPhase('unlock')
    } catch (e) {
      console.error(e)
      setError("Le schéma de base de données semble absent. As-tu exécuté supabase/schema.sql ?")
      setPhase('error')
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const b = await createBackend()
        setBackend(b)
        const u = await b.getUser()
        setUser(u)
        if (u) await afterLogin(b)
        else setPhase('login')
      } catch (e) {
        console.error(e)
        setError('Impossible de joindre le serveur. Vérifie ta connexion et la configuration.')
        setPhase('error')
      }
    })()
  }, [afterLogin])

  const lock = useCallback(() => {
    keyRef.current = null
    setEntries([])
    setSubs([])
    setPhase('unlock')
  }, [])

  // Verrouillage automatique après inactivité
  useEffect(() => {
    if (phase !== 'ready') return
    let last = Date.now()
    const touch = () => (last = Date.now())
    const check = () => {
      if (Date.now() - last > AUTO_LOCK_MINUTES * 60_000) lock()
    }
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const onVis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVis)
    const t = setInterval(check, 30_000)
    return () => {
      evs.forEach((e) => window.removeEventListener(e, touch))
      document.removeEventListener('visibilitychange', onVis)
      clearInterval(t)
    }
  }, [phase, lock])

  const vault = useMemo<Vault>(() => {
    const need = () => {
      if (!backend) throw new Error('Backend non prêt')
      return backend
    }
    const key = () => {
      if (!keyRef.current) throw new Error('Coffre verrouillé')
      return keyRef.current
    }

    return {
      phase,
      error,
      backend,
      user,
      profile,
      entries,
      subs,
      subsAvailable,

      async signIn(email, password) {
        const b = need()
        setUser(await b.signIn(email, password))
        await afterLogin(b)
      },

      async signOut() {
        keyRef.current = null
        setEntries([])
        setSubs([])
        await need().signOut()
        setUser(null)
        setProfile(null)
        setPhase('login')
      },

      async unlock(passphrase) {
        const b = need()
        let k: CryptoKey
        if (!profile) {
          const salt = C.newSalt()
          k = await C.deriveKey(passphrase, salt, C.ITERATIONS)
          const chk = await C.makeCheck(k)
          const p: VaultProfile = { salt, iterations: C.ITERATIONS, check_iv: chk.iv, check_data: chk.data }
          await b.createProfile(p)
          setProfile(p)
        } else {
          k = await C.deriveKey(passphrase, profile.salt, profile.iterations)
          if (!(await C.verifyCheck(k, profile.check_iv, profile.check_data))) throw new Error('Phrase secrète incorrecte.')
        }
        const out = await decryptAll<EntryPayload>(k, await b.listRows('entries'))
        let subRows: EncryptedRow[] = []
        try {
          subRows = await b.listRows('subscriptions')
          setSubsAvailable(true)
        } catch (e) {
          // Table pas encore créée (supabase/migrations/002_abonnements.sql)
          console.warn('Abonnements indisponibles', e)
          setSubsAvailable(false)
        }
        keyRef.current = k
        setEntries(out.sort(byUpdated))
        setSubs((await decryptAll<SubscriptionPayload>(k, subRows)).sort(byUpdated))
        setPhase('ready')
      },

      lock,

      async saveEntry({ existing, payload, kept, newFiles, onProgress }: SaveInput) {
        const b = need()
        const k = key()
        const id = existing?.id ?? crypto.randomUUID()
        const uploaded: StoredFile[] = []
        try {
          for (let i = 0; i < newFiles.length; i++) {
            const f = newFiles[i]
            onProgress?.(`Chiffrement ${i + 1}/${newFiles.length}…`)
            const fid = crypto.randomUUID()
            const path = b.filePath(fid)
            await b.uploadFile(path, await C.encryptBytes(k, await f.arrayBuffer()))
            uploaded.push({ kind: 'file', id: fid, path, name: f.name, type: f.type, size: f.size })
          }
          onProgress?.('Enregistrement…')
          const full: EntryPayload = { ...payload, files: [...kept, ...uploaded] }
          const row = await b.saveRow('entries', { id, ...(await C.encryptJSON(k, full)) })

          // Fichiers chiffrés retirés de la fiche → suppression du stockage
          const removed = (existing?.files ?? [])
            .filter((f): f is StoredFile => f.kind === 'file' && !kept.some((x) => x.id === f.id))
            .map((f) => f.path)
          b.deleteFiles(removed).catch(console.warn)

          const entry: Entry = { ...full, id: row.id, created_at: row.created_at, updated_at: row.updated_at }
          setEntries((prev) => [entry, ...prev.filter((x) => x.id !== row.id)].sort(byUpdated))
          return entry
        } catch (e) {
          b.deleteFiles(uploaded.map((u) => u.path)).catch(() => {})
          throw e
        }
      },

      async deleteEntry(entry) {
        const b = need()
        await b.deleteRow('entries', entry.id)
        const paths = entry.files.filter((f): f is StoredFile => f.kind === 'file').map((f) => f.path)
        b.deleteFiles(paths).catch(console.warn)
        setEntries((prev) => prev.filter((x) => x.id !== entry.id))
      },

      async readFile(file) {
        const raw = await need().downloadFile(file.path)
        const plain = await C.decryptBytes(key(), raw)
        return new Blob([plain], { type: file.type || 'application/octet-stream' })
      },

      async saveSub(payload, existing) {
        const id = existing?.id ?? crypto.randomUUID()
        const row = await need().saveRow('subscriptions', { id, ...(await C.encryptJSON(key(), payload)) })
        const sub: Subscription = { ...payload, id: row.id, created_at: row.created_at, updated_at: row.updated_at }
        setSubs((prev) => [sub, ...prev.filter((x) => x.id !== row.id)])
        return sub
      },

      async deleteSub(sub) {
        await need().deleteRow('subscriptions', sub.id)
        setSubs((prev) => prev.filter((x) => x.id !== sub.id))
      },
    }
  }, [phase, error, backend, user, profile, entries, subs, subsAvailable, afterLogin, lock])

  return <VaultContext.Provider value={vault}>{children}</VaultContext.Provider>
}
