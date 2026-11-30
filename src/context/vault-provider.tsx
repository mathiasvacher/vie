import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AUTO_LOCK_MINUTES } from '../config'
import { createBackend, type Backend, type Table } from '../services/backend'
import * as C from '../services/crypto'
import type {
  Birthday,
  BirthdayPayload,
  EncryptedRow,
  Entry,
  EntryPayload,
  StoredFile,
  Subscription,
  SubscriptionPayload,
  VaultProfile,
  VaultUser,
} from '../types'
import { VaultContext, type ImportResult, type Phase, type SaveInput, type Vault } from './vault-context'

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
  const [birthdays, setBirthdays] = useState<Birthday[]>([])
  const [birthdaysAvailable, setBirthdaysAvailable] = useState(true)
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
    setBirthdays([])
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
      birthdays,
      birthdaysAvailable,

      async signIn(email, password) {
        const b = need()
        setUser(await b.signIn(email, password))
        await afterLogin(b)
      },

      async signOut() {
        keyRef.current = null
        setEntries([])
        setSubs([])
        setBirthdays([])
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
        // Tables ajoutées après coup : l'appli fonctionne même si la migration n'a pas été lancée
        const optional = async (table: Table, setOk: (v: boolean) => void) => {
          try {
            const rows = await b.listRows(table)
            setOk(true)
            return rows
          } catch (e) {
            console.warn(`Table ${table} indisponible`, e)
            setOk(false)
            return [] as EncryptedRow[]
          }
        }
        const subRows = await optional('subscriptions', setSubsAvailable)
        const bdayRows = await optional('birthdays', setBirthdaysAvailable)
        keyRef.current = k
        setEntries(out.sort(byUpdated))
        setSubs((await decryptAll<SubscriptionPayload>(k, subRows)).sort(byUpdated))
        setBirthdays(await decryptAll<BirthdayPayload>(k, bdayRows))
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

      async saveBirthday(payload, existing) {
        const id = existing?.id ?? crypto.randomUUID()
        const row = await need().saveRow('birthdays', { id, ...(await C.encryptJSON(key(), payload)) })
        const b: Birthday = { ...payload, id: row.id, created_at: row.created_at, updated_at: row.updated_at }
        setBirthdays((prev) => [b, ...prev.filter((x) => x.id !== row.id)])
        return b
      },

      async deleteBirthday(bd) {
        await need().deleteRow('birthdays', bd.id)
        setBirthdays((prev) => prev.filter((x) => x.id !== bd.id))
      },

      async importData(data, onProgress) {
        const b = need()
        const k = key()
        const res: ImportResult = {
          entries: { added: 0, skipped: 0 },
          birthdays: { added: 0, skipped: 0 },
          subscriptions: { added: 0, skipped: 0 },
        }
        const norm = (v: string) => v.trim().toLowerCase()

        // Fiches : doublon si même importKey, ou même titre dans la même rubrique
        const entryKeys = new Set(entries.flatMap((e) => [e.importKey, `${e.category}|${norm(e.title)}`].filter(Boolean) as string[]))
        const newEntries: Entry[] = []
        const list = data.entries ?? []
        for (let i = 0; i < list.length; i++) {
          const p = list[i]
          onProgress?.(`Fiches ${i + 1}/${list.length}…`)
          const keyA = p.importKey
          const keyB = `${p.category}|${norm(p.title)}`
          if ((keyA && entryKeys.has(keyA)) || entryKeys.has(keyB)) {
            res.entries.skipped++
            continue
          }
          const payload: EntryPayload = { date: '', expires: '', tags: [], fields: [], notes: '', files: [], ...p }
          const row = await b.saveRow('entries', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, payload)) })
          newEntries.push({ ...payload, id: row.id, created_at: row.created_at, updated_at: row.updated_at })
          if (keyA) entryKeys.add(keyA)
          entryKeys.add(keyB)
          res.entries.added++
        }

        // Anniversaires : doublon si même nom et même date
        const newBdays: Birthday[] = []
        if (birthdaysAvailable) {
          const bKeys = new Set(birthdays.map((x) => `${norm(x.name)}|${x.day}|${x.month}`))
          for (const p of data.birthdays ?? []) {
            onProgress?.('Anniversaires…')
            const kb = `${norm(p.name)}|${p.day}|${p.month}`
            if (bKeys.has(kb)) {
              res.birthdays.skipped++
              continue
            }
            const row = await b.saveRow('birthdays', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, p)) })
            newBdays.push({ ...p, id: row.id, created_at: row.created_at, updated_at: row.updated_at })
            bKeys.add(kb)
            res.birthdays.added++
          }
        } else res.birthdays.skipped = data.birthdays?.length ?? 0

        // Abonnements : doublon si même nom
        const newSubs: Subscription[] = []
        if (subsAvailable) {
          const sKeys = new Set(subs.map((x) => norm(x.name)))
          for (const p of data.subscriptions ?? []) {
            onProgress?.('Abonnements…')
            if (sKeys.has(norm(p.name))) {
              res.subscriptions.skipped++
              continue
            }
            const row = await b.saveRow('subscriptions', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, p)) })
            newSubs.push({ ...p, id: row.id, created_at: row.created_at, updated_at: row.updated_at })
            sKeys.add(norm(p.name))
            res.subscriptions.added++
          }
        } else res.subscriptions.skipped = data.subscriptions?.length ?? 0

        setEntries((prev) => [...newEntries, ...prev].sort(byUpdated))
        setBirthdays((prev) => [...newBdays, ...prev])
        setSubs((prev) => [...newSubs, ...prev])
        return res
      },
    }
  }, [phase, error, backend, user, profile, entries, subs, subsAvailable, birthdays, birthdaysAvailable, afterLogin, lock])

  return <VaultContext.Provider value={vault}>{children}</VaultContext.Provider>
}
