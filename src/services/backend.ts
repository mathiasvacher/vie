// Deux backends interchangeables :
//  - Supabase (production) : compte, base Postgres, stockage privé
//  - Démo : localStorage + IndexedDB, rien ne sort du navigateur

import type { SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import type { EncryptedRow, VaultProfile, VaultUser } from '../types'

/** Tables au contenu chiffré (même structure : id, iv, data, dates) */
export type Table = 'entries' | 'subscriptions' | 'birthdays' | 'contacts' | 'health' | 'orders' | 'finances'

export const isDemo = !SUPABASE_URL || !SUPABASE_KEY

export interface Backend {
  getUser(): Promise<VaultUser | null>
  signIn(email: string, password: string): Promise<VaultUser>
  signOut(): Promise<void>
  getProfile(): Promise<VaultProfile | null>
  createProfile(p: VaultProfile): Promise<void>
  listRows(table: Table): Promise<EncryptedRow[]>
  saveRow(table: Table, row: { id: string; iv: string; data: string }): Promise<EncryptedRow>
  deleteRow(table: Table, id: string): Promise<void>
  filePath(fileId: string): string
  uploadFile(path: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>
  downloadFile(path: string): Promise<ArrayBuffer | Uint8Array>
  deleteFiles(paths: string[]): Promise<void>
}

export async function createBackend(): Promise<Backend> {
  if (isDemo) return new DemoBackend()
  const { createClient, processLock } = await import('@supabase/supabase-js')
  return new SupabaseBackend(
    createClient(SUPABASE_URL, SUPABASE_KEY, {
      // Le verrou par défaut (navigator.locks) peut rester bloqué sur iPhone quand l'appli
      // revient de l'arrière-plan : on utilise un verrou en mémoire, suffisant pour un seul onglet.
      auth: { persistSession: true, autoRefreshToken: true, lock: processLock },
    }),
  )
}

const ENTRY_COLS = 'id,iv,data,created_at,updated_at'
const BUCKET = 'vault'

class SupabaseBackend implements Backend {
  private user: VaultUser | null = null
  private sb: SupabaseClient
  constructor(sb: SupabaseClient) {
    this.sb = sb
  }

  async getUser() {
    const { data } = await this.sb.auth.getSession()
    const u = data.session?.user
    this.user = u ? { id: u.id, email: u.email } : null
    return this.user
  }

  async signIn(email: string, password: string) {
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : error.message)
    this.user = { id: data.user.id, email: data.user.email }
    return this.user
  }

  async signOut() {
    await this.sb.auth.signOut()
    this.user = null
  }

  async getProfile() {
    const { data, error } = await this.sb.from('vault_profile').select('salt,iterations,check_iv,check_data').maybeSingle()
    if (error) throw error
    return data as VaultProfile | null
  }

  async createProfile(p: VaultProfile) {
    const { error } = await this.sb.from('vault_profile').insert(p)
    if (error) throw error
  }

  async listRows(table: Table) {
    const { data, error } = await this.sb.from(table).select(ENTRY_COLS)
    if (error) throw error
    return data as EncryptedRow[]
  }

  async saveRow(table: Table, row: { id: string; iv: string; data: string }) {
    const { data, error } = await this.sb
      .from(table)
      .upsert({ ...row, updated_at: new Date().toISOString() })
      .select(ENTRY_COLS)
      .single()
    if (error) throw error
    return data as EncryptedRow
  }

  async deleteRow(table: Table, id: string) {
    const { error } = await this.sb.from(table).delete().eq('id', id)
    if (error) throw error
  }

  filePath(fileId: string) {
    if (!this.user) throw new Error('Non connecté')
    return `${this.user.id}/${fileId}`
  }

  async uploadFile(path: string, bytes: Uint8Array<ArrayBuffer>) {
    const blob = new Blob([bytes], { type: 'application/octet-stream' })
    const { error } = await this.sb.storage.from(BUCKET).upload(path, blob, { contentType: 'application/octet-stream' })
    if (error) throw error
  }

  async downloadFile(path: string) {
    const { data, error } = await this.sb.storage.from(BUCKET).download(path)
    if (error) throw error
    return data.arrayBuffer()
  }

  async deleteFiles(paths: string[]) {
    if (!paths.length) return
    const { error } = await this.sb.storage.from(BUCKET).remove(paths)
    if (error) throw error
  }
}

interface DemoState {
  profile: VaultProfile | null
  entries: EncryptedRow[]
  subscriptions: EncryptedRow[]
  birthdays: EncryptedRow[]
  contacts: EncryptedRow[]
  health: EncryptedRow[]
  orders: EncryptedRow[]
  finances: EncryptedRow[]
}

class DemoBackend implements Backend {
  private k = 'vie-demo'
  private user: VaultUser = { id: 'demo', email: 'mode démo' }

  private load(): DemoState {
    return { profile: null, entries: [], subscriptions: [], birthdays: [], contacts: [], health: [], orders: [], finances: [], ...JSON.parse(localStorage.getItem(this.k) || '{}') }
  }
  private save(s: DemoState) {
    localStorage.setItem(this.k, JSON.stringify(s))
  }

  async getUser() {
    return this.user
  }
  async signIn() {
    return this.user
  }
  async signOut() {}
  async getProfile() {
    return this.load().profile
  }
  async createProfile(p: VaultProfile) {
    const s = this.load()
    s.profile = p
    this.save(s)
  }
  async listRows(table: Table) {
    return this.load()[table]
  }
  async saveRow(table: Table, row: { id: string; iv: string; data: string }) {
    const s = this.load()
    const now = new Date().toISOString()
    const rows = s[table]
    const i = rows.findIndex((e) => e.id === row.id)
    const r: EncryptedRow = { ...(i >= 0 ? rows[i] : { created_at: now }), ...row, updated_at: now }
    if (i >= 0) rows[i] = r
    else rows.push(r)
    this.save(s)
    return r
  }
  async deleteRow(table: Table, id: string) {
    const s = this.load()
    s[table] = s[table].filter((e) => e.id !== id)
    this.save(s)
  }
  filePath(fileId: string) {
    return `demo/${fileId}`
  }
  async uploadFile(path: string, bytes: Uint8Array<ArrayBuffer>) {
    await idb('put', path, bytes)
  }
  async downloadFile(path: string) {
    const v = await idb<Uint8Array>('get', path)
    if (!v) throw new Error('Fichier introuvable')
    return v
  }
  async deleteFiles(paths: string[]) {
    for (const p of paths) await idb('delete', p)
  }
}

function idb<T = unknown>(op: 'put' | 'get' | 'delete', key: string, val?: unknown): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('vie-demo-files', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('f')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('f', op === 'get' ? 'readonly' : 'readwrite')
      const st = tx.objectStore('f')
      const r = op === 'put' ? st.put(val, key) : op === 'get' ? st.get(key) : st.delete(key)
      r.onsuccess = () => resolve(r.result as T | undefined)
      r.onerror = () => reject(r.error)
    }
  })
}

// ---------------------------------------------------------------------------
// Cache local des lignes CHIFFRÉES : permet d'ouvrir le coffre instantanément
// (déchiffrement local), puis de rafraîchir depuis le serveur en arrière-plan.
// Le cache ne contient que des données illisibles sans la clé.

export const TABLES: Table[] = ['entries', 'subscriptions', 'birthdays', 'contacts', 'health', 'orders', 'finances']
export type Snapshot = Partial<Record<Table, EncryptedRow[] | null>>

const cacheKey = (userId: string) => `vie-cache:${userId}`

/** Petit magasin IndexedDB (bien plus de place que localStorage, surtout sur Safari) */
function cacheDb<T>(mode: IDBTransactionMode, run: (st: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('vie-cache', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('snap')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('snap', mode)
      const r = run(tx.objectStore('snap'))
      r.onsuccess = () => resolve(r.result as T)
      r.onerror = () => reject(r.error)
      tx.oncomplete = () => db.close()
    }
  })
}

export interface CacheStatus {
  at: string
  sizeKb: number
  ok: boolean
  error?: string
}

const setStatus = (st: CacheStatus) => localStorage.setItem('vie-cache-status', JSON.stringify(st))

export const cacheStatus = (): CacheStatus | null => {
  try {
    return JSON.parse(localStorage.getItem('vie-cache-status') || 'null')
  } catch {
    return null
  }
}

export async function readCache(userId: string): Promise<Snapshot | null> {
  try {
    return (await cacheDb<Snapshot | undefined>('readonly', (st) => st.get(cacheKey(userId)))) ?? null
  } catch (e) {
    console.warn('Cache illisible', e)
    return null
  }
}

export async function writeCache(userId: string, snap: Snapshot) {
  const sizeKb = Math.round(JSON.stringify(snap).length / 1024)
  try {
    await cacheDb('readwrite', (st) => st.put(snap, cacheKey(userId)))
    setStatus({ at: new Date().toISOString(), sizeKb, ok: true })
  } catch (e) {
    console.warn('Cache non enregistré', e)
    setStatus({ at: new Date().toISOString(), sizeKb, ok: false, error: (e as Error)?.message })
  }
}

export async function clearCache(userId: string) {
  localStorage.removeItem(cacheKey(userId)) // ancienne version
  localStorage.removeItem('vie-cache-status')
  try {
    await cacheDb('readwrite', (st) => st.delete(cacheKey(userId)))
  } catch {
    /* rien */
  }
}

/** Met à jour le cache après un enregistrement ou une suppression */
export async function patchCache(userId: string, table: Table, row: EncryptedRow | null, deletedId?: string) {
  const snap = await readCache(userId)
  if (!snap?.[table]) return
  const rows = snap[table]!.filter((r) => r.id !== (row?.id ?? deletedId))
  if (row) rows.push(row)
  snap[table] = rows
  await writeCache(userId, snap)
}

/** Télécharge toutes les tables en parallèle (null = table absente côté serveur) */
export async function fetchSnapshot(b: Backend): Promise<Snapshot> {
  const res = await Promise.all(
    TABLES.map(async (t) => {
      try {
        return [t, await b.listRows(t)] as const
      } catch (e) {
        if (t === 'entries') throw e
        console.warn(`Table ${t} indisponible`, e)
        return [t, null] as const
      }
    }),
  )
  return Object.fromEntries(res) as Snapshot
}

/** Enveloppe un backend pour que chaque écriture mette aussi à jour le cache local */
export function withCachePatch(b: Backend, userId: string): Backend {
  return new Proxy(b, {
    get(target, prop, receiver) {
      if (prop === 'saveRow')
        return async (table: Table, row: { id: string; iv: string; data: string }) => {
          const r = await target.saveRow(table, row)
          patchCache(userId, table, r).catch(() => {})
          return r
        }
      if (prop === 'deleteRow')
        return async (table: Table, id: string) => {
          await target.deleteRow(table, id)
          patchCache(userId, table, null, id).catch(() => {})
        }
      const v = Reflect.get(target, prop, receiver)
      return typeof v === 'function' ? v.bind(target) : v
    },
  })
}
