import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AUTO_LOCK_MINUTES } from '../config'
import { clearCache, createBackend, fetchSnapshot, withCachePatch, readCache, writeCache, type Backend, type Snapshot, type Table } from '../services/backend'
import * as C from '../services/crypto'
import { mark, saveTiming } from '../utils/timing'
import { clearKey, loadKey, saveKey, stayUnlocked } from '../services/keystore'
import type {
  Birthday,
  BirthdayPayload,
  Contact,
  ContactPayload,
  EncryptedRow,
  Entry,
  EntryPayload,
  HealthItem,
  HealthPayload,
  Order,
  OrderPayload,
  Account,
  AccountPayload,
  StoredFile,
  Subscription,
  SubscriptionPayload,
  VaultProfile,
  VaultUser,
} from '../types'
import { VaultContext, type ImportResult, type Phase, type SaveInput, type TrashItem, type Vault } from './vault-context'

const byUpdated = (a: { updated_at: string }, b: { updated_at: string }) => (b.updated_at || '').localeCompare(a.updated_at || '')

/** Échoue avec un message clair si le serveur ne répond pas */
function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Le serveur ne répond pas (${what}). Vérifie ta connexion puis réessaie.`)), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        resolve(v)
      },
      (e) => {
        clearTimeout(t)
        reject(e)
      },
    )
  })
}

/** Réessaie une opération réseau (délai dépassé, coupure) avant d'abandonner */
async function retry<T>(fn: () => Promise<T>, what: string, tries = 3): Promise<T> {
  let last: unknown
  for (let i = 0; i < tries; i++) {
    try {
      return await withTimeout(fn(), 45_000, what)
    } catch (e) {
      last = e
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
    }
  }
  throw last
}

/** Compare des noms de fichiers sans tenir compte des espaces ni du dossier */
const fileKey = (n: string) =>
  (n.split('›').pop() ?? n)
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

// Profil du coffre (sel + valeur de contrôle) et dernier utilisateur : rien de secret,
// gardés sur l'appareil pour afficher l'écran de déverrouillage sans attendre le serveur.
const profileKey = (uid: string) => `vie-profile:${uid}`
const rememberProfile = (uid: string, p: VaultProfile | null) => {
  if (p) localStorage.setItem(profileKey(uid), JSON.stringify(p))
}

type AnyRow = { id: string; created_at: string; updated_at: string; deletedAt?: string } & Record<string, unknown>

const TRASH_DAYS = 30

/** Titre lisible d'un élément, quelle que soit sa table */
const titleOf = (x: AnyRow) => String(x.title ?? x.name ?? x.merchant ?? 'Élément')

type Row<T> = T & { id: string; created_at: string; updated_at: string }

async function decryptAll<T>(k: CryptoKey, rows: EncryptedRow[]): Promise<Row<T>[]> {
  const out = await Promise.all(
    rows.map(async (r): Promise<Row<T> | null> => {
      try {
        const d = await C.decryptJSON<T>(k, r)
        return { ...d, id: r.id, created_at: r.created_at, updated_at: r.updated_at }
      } catch {
        console.warn('Ligne illisible', r.id)
        return null
      }
    }),
  )
  const ok: Row<T>[] = []
  for (const x of out) if (x !== null) ok.push(x as Row<T>)
  return ok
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
  const [contacts, setContacts] = useState<Contact[]>([])
  const [contactsAvailable, setContactsAvailable] = useState(true)
  const [health, setHealth] = useState<HealthItem[]>([])
  const [healthAvailable, setHealthAvailable] = useState(true)
  const [orders, setOrders] = useState<Order[]>([])
  const [ordersAvailable, setOrdersAvailable] = useState(true)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountsAvailable, setAccountsAvailable] = useState(true)
  const [trash, setTrash] = useState<(TrashItem & { item: AnyRow })[]>([])
  const keyRef = useRef<CryptoKey | null>(null)
  // Données chiffrées téléchargées pendant l'écran de déverrouillage (Face ID / phrase)
  const prefetchRef = useRef<Promise<Snapshot> | null>(null)
  const backendRef = useRef<Promise<Backend> | null>(null)

  // Dès l'écran de déverrouillage, on télécharge les données chiffrées en parallèle
  useEffect(() => {
    if (phase === 'unlock' && backend && user && !prefetchRef.current) {
      const p = withTimeout(fetchSnapshot(backend), 20_000, 'chargement des données')
      p.catch(() => {
        if (prefetchRef.current === p) prefetchRef.current = null
      })
      prefetchRef.current = p
    }
  }, [phase, backend, user])

  const afterLogin = useCallback(async (b: Backend, u: VaultUser) => {
    try {
      const p = await withTimeout(b.getProfile(), 20_000, 'profil du coffre')
      setProfile(p)
      rememberProfile(u.id, p)
      setPhase((ph) => (ph === 'ready' ? ph : 'unlock'))
    } catch (e) {
      console.error(e)
      setError("Le schéma de base de données semble absent. As-tu exécuté supabase/schema.sql ?")
      setPhase('error')
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      mark('démarrage')
      // Ouverture instantanée : dernier utilisateur + profil connus sur cet appareil
      let fast = false
      try {
        const lu = JSON.parse(localStorage.getItem('vie-last-user') || 'null') as VaultUser | null
        const lp = lu && (JSON.parse(localStorage.getItem(profileKey(lu.id)) || 'null') as VaultProfile | null)
        if (lu && lp) {
          setUser(lu)
          setProfile(lp)
          setPhase('unlock')
          mark('écran de déverrouillage')
          fast = true
        }
      } catch {
        /* cache illisible : chemin normal */
      }
      try {
        backendRef.current = createBackend()
        const b = await backendRef.current
        setBackend(b)
        const u = await withTimeout(b.getUser(), 20_000, 'session')
        mark('session vérifiée')
        if (u) localStorage.setItem('vie-last-user', JSON.stringify(u))
        setUser(u)
        if (u) {
          if (fast) {
            // Vérification du profil en arrière-plan
            b.getProfile()
              .then((p) => {
                if (p) {
                  setProfile(p)
                  rememberProfile(u.id, p)
                }
              })
              .catch(() => {})
          } else {
            await afterLogin(b, u)
            mark('écran de déverrouillage')
          }
        } else {
          localStorage.removeItem('vie-last-user')
          setPhase('login')
        }
      } catch (e) {
        console.error(e)
        if (!fast) {
          setError('Impossible de joindre le serveur. Vérifie ta connexion et la configuration.')
          setPhase('error')
        }
      }
    })()
  }, [afterLogin])

  const lock = useCallback(() => {
    if (user) clearKey(user.id)
    keyRef.current = null
    setEntries([])
    setSubs([])
    setBirthdays([])
    setContacts([])
    setHealth([])
    setOrders([])
    setAccounts([])
    setPhase('unlock')
  }, [user])

  // Verrouillage automatique après inactivité
  useEffect(() => {
    if (phase !== 'ready' || stayUnlocked()) return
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
      return user ? withCachePatch(backend, user.id) : backend
    }
    /** Backend, en attendant sa création si le déverrouillage a été plus rapide */
    const ready = async () => {
      const b = backend ?? (backendRef.current ? await backendRef.current : null)
      if (!b) throw new Error('Backend non prêt')
      return user ? withCachePatch(b, user.id) : b
    }
    const key = () => {
      if (!keyRef.current) throw new Error('Coffre verrouillé')
      return keyRef.current
    }

    /** Déchiffre un instantané et met à jour l'état */
    const apply = async (k: CryptoKey, snap: Snapshot) => {
      const [e, su, bd, co, he, or, fi] = await Promise.all([
        decryptAll<EntryPayload>(k, snap.entries ?? []),
        decryptAll<SubscriptionPayload>(k, snap.subscriptions ?? []),
        decryptAll<BirthdayPayload>(k, snap.birthdays ?? []),
        decryptAll<ContactPayload>(k, snap.contacts ?? []),
        decryptAll<HealthPayload>(k, snap.health ?? []),
        decryptAll<OrderPayload>(k, snap.orders ?? []),
        decryptAll<AccountPayload>(k, snap.finances ?? []),
      ])
      setSubsAvailable(snap.subscriptions !== null)
      setBirthdaysAvailable(snap.birthdays !== null)
      setContactsAvailable(snap.contacts !== null)
      setHealthAvailable(snap.health !== null)
      setOrdersAvailable(snap.orders !== null)
      setAccountsAvailable(snap.finances !== null)
      const live = <T extends { deletedAt?: string }>(xs: T[]) => xs.filter((x) => !x.deletedAt)
      const dead = (table: Table, xs: { deletedAt?: string }[]) =>
        (xs as AnyRow[]).filter((x) => x.deletedAt).map((x) => ({ table, id: x.id, title: titleOf(x), deletedAt: x.deletedAt!, item: x }))
      setEntries(live(e).sort(byUpdated))
      setSubs(live(su).sort(byUpdated))
      setBirthdays(live(bd))
      setContacts(live(co))
      setHealth(live(he))
      setOrders(live(or).sort(byUpdated))
      setAccounts(live(fi))
      const t = [
        ...dead('entries', e),
        ...dead('subscriptions', su),
        ...dead('birthdays', bd),
        ...dead('contacts', co),
        ...dead('health', he),
        ...dead('orders', or),
        ...dead('finances', fi),
      ].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
      setTrash(t)
      return t
    }

    /** Accès générique aux listes, par table */
    const setters: Record<Table, (f: (prev: AnyRow[]) => AnyRow[]) => void> = {
      entries: (f) => setEntries((p) => f(p as unknown as AnyRow[]) as unknown as Entry[]),
      subscriptions: (f) => setSubs((p) => f(p as unknown as AnyRow[]) as unknown as Subscription[]),
      birthdays: (f) => setBirthdays((p) => f(p as unknown as AnyRow[]) as unknown as Birthday[]),
      contacts: (f) => setContacts((p) => f(p as unknown as AnyRow[]) as unknown as Contact[]),
      health: (f) => setHealth((p) => f(p as unknown as AnyRow[]) as unknown as HealthItem[]),
      orders: (f) => setOrders((p) => f(p as unknown as AnyRow[]) as unknown as Order[]),
      finances: (f) => setAccounts((p) => f(p as unknown as AnyRow[]) as unknown as Account[]),
    }

    const strip = (x: AnyRow) => {
      const { id, created_at, updated_at, ...p } = x
      void id
      void created_at
      void updated_at
      return p
    }

    /** Met un élément à la corbeille (récupérable 30 jours) */
    const toTrash = async (table: Table, x: AnyRow) => {
      const deletedAt = new Date().toISOString()
      await need().saveRow(table, { id: x.id, ...(await C.encryptJSON(key(), { ...strip(x), deletedAt })) })
      setters[table]((prev) => prev.filter((y) => y.id !== x.id))
      setTrash((prev) => [{ table, id: x.id, title: titleOf(x), deletedAt, item: { ...x, deletedAt } }, ...prev])
    }

    /** Suppression définitive (et des fichiers chiffrés d'un document) */
    const purge = async (t: TrashItem & { item: AnyRow }) => {
      const b = need()
      await b.deleteRow(t.table, t.id)
      if (t.table === 'entries') {
        const files = (t.item.files as Entry['files'] | undefined) ?? []
        b.deleteFiles(files.filter((f): f is StoredFile => f.kind === 'file').map((f) => f.path)).catch(console.warn)
      }
      setTrash((prev) => prev.filter((x) => x.id !== t.id))
    }

    /** Vide la corbeille des éléments de plus de 30 jours (en arrière-plan) */
    const autoPurge = (_b: Backend, t: (TrashItem & { item: AnyRow })[]) => {
      const limit = Date.now() - TRASH_DAYS * 864e5
      for (const x of t) if (new Date(x.deletedAt).getTime() < limit) purge(x).catch(console.warn)
    }

    const loadAll = async (b: Backend, k: CryptoKey) => {
      const uid = user?.id ?? 'demo'
      const fresh = prefetchRef.current ?? withTimeout(fetchSnapshot(b), 20_000, 'chargement des données')
      prefetchRef.current = null
      keyRef.current = k
      mark('clé obtenue')
      if (stayUnlocked()) saveKey(uid, k)
      const cached = await readCache(uid)
      mark(cached?.entries ? 'cache trouvé' : 'cache absent')
      if (cached?.entries) {
        // Ouverture instantanée depuis le cache, puis mise à jour depuis le serveur
        await apply(k, cached)
        setPhase('ready')
        mark('coffre ouvert (cache)')
        saveTiming()
        fresh
          .then(async (snap) => {
            if (keyRef.current !== k) return
            const t = await apply(k, snap)
            await writeCache(uid, snap)
            autoPurge(b, t)
          })
          .catch((e) => console.warn('Rafraîchissement impossible, données du cache affichées', e))
        return
      }
      const snap = await fresh
      const t = await apply(k, snap)
      writeCache(uid, snap).catch(() => {})
      autoPurge(b, t)
      setPhase('ready')
      mark('coffre ouvert (serveur)')
      saveTiming()
    }

    /** Enregistre une ligne chiffrée et met à jour la liste correspondante */
    async function saveIn<P extends object, T extends P & { id: string }>(
      table: Table,
      payload: P,
      existing: { id: string } | null,
      set: React.Dispatch<React.SetStateAction<T[]>>,
    ): Promise<T> {
      const id = existing?.id ?? crypto.randomUUID()
      const row = await need().saveRow(table, { id, ...(await C.encryptJSON(key(), payload)) })
      const item = { ...payload, id: row.id, created_at: row.created_at, updated_at: row.updated_at } as unknown as T
      set((prev) => [item, ...prev.filter((x) => x.id !== row.id)])
      return item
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
      contacts,
      health,
      contactsAvailable,
      healthAvailable,
      orders,
      ordersAvailable,
      accounts,
      accountsAvailable,
      trash: trash.map(({ table, id, title, deletedAt }) => ({ table, id, title, deletedAt })),

      async restoreFromTrash(t) {
        const full = trash.find((x) => x.id === t.id)
        if (!full) return
        const { deletedAt, ...rest } = full.item
        void deletedAt
        const row = await need().saveRow(t.table, { id: t.id, ...(await C.encryptJSON(key(), strip(rest as AnyRow))) })
        setters[t.table]((prev) => [{ ...rest, created_at: row.created_at, updated_at: row.updated_at } as AnyRow, ...prev])
        setTrash((prev) => prev.filter((x) => x.id !== t.id))
      },

      async purgeFromTrash(t) {
        const full = trash.find((x) => x.id === t.id)
        if (full) await purge(full)
      },

      async signIn(email, password) {
        const b = need()
        const u = await b.signIn(email, password)
        localStorage.setItem('vie-last-user', JSON.stringify(u))
        setUser(u)
        await afterLogin(b, u)
      },

      async signOut() {
        keyRef.current = null
        setEntries([])
        setSubs([])
        setBirthdays([])
        setContacts([])
        setHealth([])
        if (user) {
          clearCache(user.id).catch(() => {})
          clearKey(user.id)
          localStorage.removeItem(profileKey(user.id))
        }
        localStorage.removeItem('vie-last-user')
        prefetchRef.current = null
        await need().signOut()
        setUser(null)
        setProfile(null)
        setPhase('login')
      },

      async unlock(passphrase) {
        const b = await ready()
        let k: CryptoKey
        if (!profile) {
          const salt = C.newSalt()
          k = await C.deriveKey(passphrase, salt, C.ITERATIONS)
          const chk = await C.makeCheck(k)
          const p: VaultProfile = { salt, iterations: C.ITERATIONS, check_iv: chk.iv, check_data: chk.data }
          await withTimeout(b.createProfile(p), 20_000, 'création du coffre')
          setProfile(p)
          if (user) rememberProfile(user.id, p)
        } else {
          k = await C.deriveKey(passphrase, profile.salt, profile.iterations)
          if (!(await C.verifyCheck(k, profile.check_iv, profile.check_data))) throw new Error('Phrase secrète incorrecte.')
        }
        await loadAll(b, k)
      },

      async unlockWithStoredKey() {
        if (!profile || !user || !stayUnlocked()) return false
        const k = await loadKey(user.id)
        if (!k) return false
        if (!(await C.verifyCheck(k, profile.check_iv, profile.check_data))) {
          await clearKey(user.id)
          return false
        }
        mark('clé gardée sur l’appareil')
        await loadAll(await ready(), k)
        return true
      },

      async unlockWithRawKey(raw) {
        if (!profile) throw new Error('Coffre non initialisé')
        const k = await C.importRawKey(raw)
        if (!(await C.verifyCheck(k, profile.check_iv, profile.check_data))) throw new Error('Clé Face ID invalide : déverrouille avec ta phrase secrète.')
        await loadAll(await ready(), k)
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

      deleteEntry: (entry) => toTrash('entries', entry as unknown as AnyRow),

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

      deleteSub: (sub) => toTrash('subscriptions', sub as unknown as AnyRow),

      saveBirthday: (payload, existing) => saveIn<BirthdayPayload, Birthday>('birthdays', payload, existing, setBirthdays),
      saveContact: (payload, existing) => saveIn<ContactPayload, Contact>('contacts', payload, existing, setContacts),
      saveHealth: (payload, existing) => saveIn<HealthPayload, HealthItem>('health', payload, existing, setHealth),
      saveOrder: (payload, existing) => saveIn<OrderPayload, Order>('orders', payload, existing, setOrders),

      saveAccount: (payload, existing) => saveIn<AccountPayload, Account>('finances', payload, existing, setAccounts),

      deleteAccount: (a) => toTrash('finances', a as unknown as AnyRow),

      deleteOrder: (o) => toTrash('orders', o as unknown as AnyRow),

      deleteContact: (c) => toTrash('contacts', c as unknown as AnyRow),

      deleteHealth: (h) => toTrash('health', h as unknown as AnyRow),

      deleteBirthday: (bd) => toTrash('birthdays', bd as unknown as AnyRow),

      async importData(data, onProgress) {
        const b = need()
        const k = key()
        const res: ImportResult = {
          entries: { added: 0, skipped: 0, updated: 0 },
          failedFiles: [],
          contacts: { added: 0, skipped: 0, updated: 0 },
          health: { added: 0, skipped: 0, updated: 0 },
          orders: { added: 0, skipped: 0 },
          accounts: { added: 0, skipped: 0 },
          birthdays: { added: 0, skipped: 0 },
          subscriptions: { added: 0, skipped: 0 },
        }
        const norm = (v: string) => v.trim().toLowerCase()

        // Fiches : doublon si même importKey, ou même titre dans la même rubrique.
        // Une fiche déjà importée sans sous-catégorie reçoit celle du fichier.
        const byKey = new Map<string, Entry>()
        for (const e of entries) {
          if (e.importKey) byKey.set(e.importKey, e)
          byKey.set(`${e.category}|${norm(e.title)}`, e)
        }
        const newEntries: Entry[] = []
        const updated: Entry[] = []
        const list = data.entries ?? []
        for (let i = 0; i < list.length; i++) {
          const p = list[i]
          onProgress?.(`Documents ${i + 1}/${list.length}…`)
          const found = (p.importKey && byKey.get(p.importKey)) || byKey.get(`${p.category}|${norm(p.title)}`)
          if (found) {
            // Fiche déjà présente : on la complète sans écraser tes modifications
            const { id, created_at, updated_at, ...cur } = found
            void created_at
            void updated_at
            const next: EntryPayload = { ...cur, tags: [...cur.tags], fields: [...cur.fields], files: [...cur.files] }
            let changed = false
            if (p.subcategory && !next.subcategory) {
              next.subcategory = p.subcategory
              changed = true
            }
            if (p.expires && !next.expires) {
              next.expires = p.expires
              changed = true
            }
            if (p.date && !next.date) {
              next.date = p.date
              changed = true
            }
            for (const t of p.tags ?? [])
              if (!next.tags.some((x) => norm(x) === norm(t))) {
                next.tags.push(t)
                changed = true
              }
            for (const f of p.fields ?? [])
              if (!next.fields.some((x) => norm(x.label) === norm(f.label))) {
                next.fields.push(f)
                changed = true
              }
            for (const f of p.files ?? []) {
              const i =
                f.kind === 'upload'
                  ? next.files.findIndex(
                      (x) =>
                        x.kind === 'file' &&
                        (x.name === f.name || fileKey(x.name) === fileKey(f.origName ?? '') || (x.keywords ?? []).some((kw) => fileKey(kw) === fileKey(f.origName ?? ''))),
                    )
                  : next.files.findIndex((x) => x.id === f.id)
              if (i >= 0) {
                const cur2 = next.files[i]
                const kw = f.keywords ?? cur2.keywords ?? []
                const pin = f.pinned ?? cur2.pinned
                if (cur2.name !== f.name || JSON.stringify(cur2.keywords ?? []) !== JSON.stringify(kw) || !!cur2.pinned !== !!pin) {
                  next.files[i] = { ...cur2, name: f.name, keywords: kw, pinned: pin }
                  changed = true
                }
              } else if (f.kind !== 'upload') {
                next.files.push(f)
                changed = true
              } else {
                onProgress?.(`Envoi chiffré de ${f.name}…`)
                const fid = crypto.randomUUID()
                const path = b.filePath(fid)
                const bytes = C.fromB64(f.dataB64)
                try {
                  const enc = await C.encryptBytes(k, bytes.buffer)
                  await retry(() => b.uploadFile(path, enc), `envoi de ${f.name}`)
                  next.files.push({ kind: 'file', id: fid, path, name: f.name, type: f.type, size: bytes.byteLength, keywords: f.keywords })
                  changed = true
                } catch (e) {
                  console.warn('Envoi impossible', f.name, e)
                  res.failedFiles.push(f.name)
                }
              }
            }
            if (changed) {
              const sealed = await C.encryptJSON(k, next)
              const row = await retry(() => b.saveRow('entries', { id, ...sealed }), 'enregistrement des documents')
              updated.push({ ...next, id, created_at: row.created_at, updated_at: row.updated_at })
              res.entries.updated++
            } else res.entries.skipped++
            continue
          }
          // Fichiers embarqués : chiffrés puis envoyés dans le stockage de l'appli
          const files: EntryPayload['files'] = []
          for (const f of p.files ?? []) {
            if (f.kind !== 'upload') {
              files.push(f)
              continue
            }
            onProgress?.(`Envoi chiffré de ${f.name}…`)
            const fid = crypto.randomUUID()
            const path = b.filePath(fid)
            const bytes = C.fromB64(f.dataB64)
            try {
              const enc = await C.encryptBytes(k, bytes.buffer)
              await retry(() => b.uploadFile(path, enc), `envoi de ${f.name}`)
              files.push({ kind: 'file', id: fid, path, name: f.name, type: f.type, size: bytes.byteLength, keywords: f.keywords })
            } catch (e) {
              console.warn('Envoi impossible', f.name, e)
              res.failedFiles.push(f.name)
            }
          }
          const payload: EntryPayload = { date: '', expires: '', tags: [], fields: [], notes: '', ...p, files }
          const sealedNew = await C.encryptJSON(k, payload)
          const newId = crypto.randomUUID()
          const row = await retry(() => b.saveRow('entries', { id: newId, ...sealedNew }), 'enregistrement des documents')
          const entry = { ...payload, id: row.id, created_at: row.created_at, updated_at: row.updated_at }
          newEntries.push(entry)
          if (p.importKey) byKey.set(p.importKey, entry)
          byKey.set(`${p.category}|${norm(p.title)}`, entry)
          res.entries.added++
        }

        // Contacts : doublon si même nom
        // Un contact déjà présent est complété (numéro, email, adresse manquants)
        const newContacts: Contact[] = []
        const updContacts: Contact[] = []
        if (contactsAvailable) {
          const cKeys = new Set(contacts.map((x) => norm(x.name)))
          for (const p of data.contacts ?? []) {
            onProgress?.('Contacts…')
            if (cKeys.has(norm(p.name))) {
              const found = contacts.find((x) => norm(x.name) === norm(p.name))!
              const next = { ...found }
              let changed = false
              const digits = (x: string) => x.replace(/\D/g, '')
              const newPhones = p.phones.filter((ph) => !next.phones.some((x) => digits(x) === digits(ph)))
              const newEmails = p.emails.filter((m) => !next.emails.includes(m))
              if (newPhones.length) next.phones = [...next.phones, ...newPhones]
              if (newEmails.length) next.emails = [...next.emails, ...newEmails]
              if (p.address && !next.address) next.address = p.address
              const fixNotes = p.notes !== undefined && /ajoute/i.test(next.notes) && p.notes !== next.notes
              if (fixNotes) next.notes = p.notes
              changed = newPhones.length > 0 || newEmails.length > 0 || next.address !== found.address || fixNotes
              if (changed) {
                const { id, created_at, updated_at, ...payload } = next
                void created_at
                void updated_at
                const row = await b.saveRow('contacts', { id, ...(await C.encryptJSON(k, payload)) })
                updContacts.push({ ...next, updated_at: row.updated_at })
                res.contacts.updated++
              } else res.contacts.skipped++
              continue
            }
            const row = await b.saveRow('contacts', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, p)) })
            newContacts.push({ ...p, id: row.id, created_at: row.created_at, updated_at: row.updated_at })
            cKeys.add(norm(p.name))
            res.contacts.added++
          }
        } else res.contacts.skipped = data.contacts?.length ?? 0

        // Suivi médical : doublon si même importKey (ou même type + titre + date).
        // Un élément déjà présent mais vide (ex. groupe sanguin) est complété.
        const newHealth: HealthItem[] = []
        const updHealth: HealthItem[] = []
        if (healthAvailable) {
          const hKey = (x: { kind: string; title: string; date: string }) => `${x.kind}|${norm(x.title)}|${x.date}`
          const byHKey = new Map<string, HealthItem>()
          for (const x of health) {
            if (x.importKey) byHKey.set(x.importKey, x)
            byHKey.set(hKey(x), x)
          }
          for (const p of data.health ?? []) {
            onProgress?.('Suivi médical…')
            const found = (p.importKey && byHKey.get(p.importKey)) || byHKey.get(hKey(p))
            if (found) {
              const fill = (['value', 'time', 'who', 'next'] as const).filter((f) => p[f] && !found[f])
              const dateChanged = p.kind === 'appointment' && p.date && p.date !== found.date && found.notes?.includes('à préciser')
              if (fill.length || dateChanged) {
                const { id, created_at, updated_at, ...cur } = found
                void created_at
                void updated_at
                const next: HealthPayload = { ...cur }
                for (const f of fill) next[f] = p[f]
                if (dateChanged) next.date = p.date
                if (p.notes !== undefined && (found.notes === 'À compléter' || dateChanged)) next.notes = p.notes
                const row = await b.saveRow('health', { id, ...(await C.encryptJSON(k, next)) })
                updHealth.push({ ...next, id, created_at: row.created_at, updated_at: row.updated_at })
                res.health.updated++
              } else res.health.skipped++
              continue
            }
            const row = await b.saveRow('health', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, p)) })
            const item = { ...p, id: row.id, created_at: row.created_at, updated_at: row.updated_at }
            newHealth.push(item)
            if (p.importKey) byHKey.set(p.importKey, item)
            byHKey.set(hKey(p), item)
            res.health.added++
          }
        } else res.health.skipped = data.health?.length ?? 0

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

        // Commandes : doublon si même importKey
        const newOrders: Order[] = []
        if (ordersAvailable) {
          const oKeys = new Set(orders.map((x) => x.importKey).filter(Boolean))
          for (const p of data.orders ?? []) {
            onProgress?.('Commandes…')
            if (p.importKey && oKeys.has(p.importKey)) {
              res.orders.skipped++
              continue
            }
            const row = await b.saveRow('orders', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, p)) })
            newOrders.push({ ...p, id: row.id, created_at: row.created_at, updated_at: row.updated_at })
            if (p.importKey) oKeys.add(p.importKey)
            res.orders.added++
          }
        } else res.orders.skipped = data.orders?.length ?? 0
        setOrders((prev) => [...newOrders, ...prev])

        // Comptes : doublon si même importKey ou même nom
        const newAccounts: Account[] = []
        if (accountsAvailable) {
          const aKeys = new Set(accounts.flatMap((x) => [x.importKey, norm(x.name)].filter(Boolean)))
          for (const p of data.accounts ?? []) {
            onProgress?.('Comptes…')
            if ((p.importKey && aKeys.has(p.importKey)) || aKeys.has(norm(p.name))) {
              res.accounts.skipped++
              continue
            }
            const row = await b.saveRow('finances', { id: crypto.randomUUID(), ...(await C.encryptJSON(k, p)) })
            newAccounts.push({ ...p, id: row.id, created_at: row.created_at, updated_at: row.updated_at })
            if (p.importKey) aKeys.add(p.importKey)
            aKeys.add(norm(p.name))
            res.accounts.added++
          }
        } else res.accounts.skipped = data.accounts?.length ?? 0
        setAccounts((prev) => [...newAccounts, ...prev])

        const upd = new Map(updated.map((e) => [e.id, e]))
        setEntries((prev) => [...newEntries, ...prev.map((e) => upd.get(e.id) ?? e)].sort(byUpdated))
        const updC = new Map(updContacts.map((c) => [c.id, c]))
        setContacts((prev) => [...newContacts, ...prev.map((c) => updC.get(c.id) ?? c)])
        const updH = new Map(updHealth.map((h) => [h.id, h]))
        setHealth((prev) => [...newHealth, ...prev.map((h) => updH.get(h.id) ?? h)])
        setBirthdays((prev) => [...newBdays, ...prev])
        setSubs((prev) => [...newSubs, ...prev])
        return res
      },
    }
  }, [phase, error, backend, user, profile, entries, subs, subsAvailable, birthdays, birthdaysAvailable, contacts, contactsAvailable, health, healthAvailable, orders, ordersAvailable, accounts, accountsAvailable, trash, afterLogin, lock])

  return <VaultContext.Provider value={vault}>{children}</VaultContext.Provider>
}
