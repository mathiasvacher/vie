import { createContext, useContext } from 'react'
import type { Backend } from '../services/backend'
import type { Attachment, Entry, EntryPayload, StoredFile, Subscription, SubscriptionPayload, VaultProfile, VaultUser } from '../types'

export type Phase = 'loading' | 'error' | 'login' | 'unlock' | 'ready'

export interface SaveInput {
  existing: Entry | null
  payload: Omit<EntryPayload, 'files'>
  kept: Attachment[]
  newFiles: File[]
  onProgress?: (msg: string) => void
}

export interface Vault {
  phase: Phase
  error: string
  backend: Backend | null
  user: VaultUser | null
  profile: VaultProfile | null
  entries: Entry[]
  subs: Subscription[]
  /** false si la table des abonnements n'existe pas encore côté serveur */
  subsAvailable: boolean
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  unlock(passphrase: string): Promise<void>
  lock(): void
  saveEntry(input: SaveInput): Promise<Entry>
  deleteEntry(entry: Entry): Promise<void>
  readFile(file: StoredFile): Promise<Blob>
  saveSub(payload: SubscriptionPayload, existing: Subscription | null): Promise<Subscription>
  deleteSub(sub: Subscription): Promise<void>
}

export const VaultContext = createContext<Vault | null>(null)

export function useVault() {
  const v = useContext(VaultContext)
  if (!v) throw new Error('useVault doit être utilisé dans <VaultProvider>')
  return v
}
