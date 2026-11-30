import { createContext, useContext } from 'react'
import type { Backend } from '../services/backend'
import type {
  Attachment,
  Birthday,
  BirthdayPayload,
  Entry,
  EntryPayload,
  StoredFile,
  Subscription,
  SubscriptionPayload,
  VaultProfile,
  VaultUser,
} from '../types'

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
  birthdays: Birthday[]
  /** false si la table des anniversaires n'existe pas encore côté serveur */
  birthdaysAvailable: boolean
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  unlock(passphrase: string): Promise<void>
  lock(): void
  saveEntry(input: SaveInput): Promise<Entry>
  deleteEntry(entry: Entry): Promise<void>
  readFile(file: StoredFile): Promise<Blob>
  saveSub(payload: SubscriptionPayload, existing: Subscription | null): Promise<Subscription>
  deleteSub(sub: Subscription): Promise<void>
  saveBirthday(payload: BirthdayPayload, existing: Birthday | null): Promise<Birthday>
  deleteBirthday(b: Birthday): Promise<void>
  importData(data: ImportFile, onProgress?: (msg: string) => void): Promise<ImportResult>
}

/** Fichier d'import (préparé hors de l'appli, chiffré au moment de l'import) */
export interface ImportFile {
  version: 1
  entries?: (Partial<EntryPayload> & Pick<EntryPayload, 'title' | 'category'>)[]
  birthdays?: BirthdayPayload[]
  subscriptions?: SubscriptionPayload[]
}

export interface ImportResult {
  entries: { added: number; skipped: number }
  birthdays: { added: number; skipped: number }
  subscriptions: { added: number; skipped: number }
}

export const VaultContext = createContext<Vault | null>(null)

export function useVault() {
  const v = useContext(VaultContext)
  if (!v) throw new Error('useVault doit être utilisé dans <VaultProvider>')
  return v
}
