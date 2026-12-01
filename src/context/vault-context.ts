import { createContext, useContext } from 'react'
import type { Backend, Table } from '../services/backend'
import type {
  Attachment,
  Birthday,
  BirthdayPayload,
  Contact,
  ContactPayload,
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
  contacts: Contact[]
  health: HealthItem[]
  /** false si les tables contacts / santé n'existent pas encore côté serveur */
  contactsAvailable: boolean
  healthAvailable: boolean
  orders: Order[]
  /** false si la table des commandes n'existe pas encore côté serveur */
  ordersAvailable: boolean
  accounts: Account[]
  /** false si la table des finances n'existe pas encore côté serveur */
  accountsAvailable: boolean
  trash: TrashItem[]
  restoreFromTrash(t: TrashItem): Promise<void>
  purgeFromTrash(t: TrashItem): Promise<void>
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
  saveContact(payload: ContactPayload, existing: Contact | null): Promise<Contact>
  deleteContact(c: Contact): Promise<void>
  saveHealth(payload: HealthPayload, existing: HealthItem | null): Promise<HealthItem>
  deleteHealth(h: HealthItem): Promise<void>
  saveOrder(payload: OrderPayload, existing: Order | null): Promise<Order>
  deleteOrder(o: Order): Promise<void>
  saveAccount(payload: AccountPayload, existing: Account | null): Promise<Account>
  deleteAccount(a: Account): Promise<void>
  /** clé brute de la phrase secrète, pour activer Face ID (vérifiée avant usage) */
  unlockWithRawKey(raw: Uint8Array<ArrayBuffer>): Promise<void>
  /** Ouvre le coffre avec la clé gardée sur l'appareil (option « rester déverrouillé ») */
  unlockWithStoredKey(): Promise<boolean>
  importData(data: ImportFile, onProgress?: (msg: string) => void): Promise<ImportResult>
}

/** Fichier d'import (préparé hors de l'appli, chiffré au moment de l'import) */
/** Fichier embarqué dans l'import : envoyé chiffré dans le stockage de l'appli */
export interface ImportUpload {
  kind: 'upload'
  name: string
  type: string
  dataB64: string
  /** nom donné lors d'un import précédent (pour retrouver le fichier déjà envoyé) */
  origName?: string
  keywords?: string[]
  pinned?: boolean
}

export interface ImportFile {
  version: 1
  entries?: (Partial<Omit<EntryPayload, 'files'>> &
    Pick<EntryPayload, 'title' | 'category'> & { files?: (EntryPayload['files'][number] | ImportUpload)[] })[]
  contacts?: ContactPayload[]
  health?: HealthPayload[]
  orders?: OrderPayload[]
  accounts?: AccountPayload[]
  birthdays?: BirthdayPayload[]
  subscriptions?: SubscriptionPayload[]
}

export interface ImportResult {
  entries: { added: number; skipped: number; updated: number }
  /** documents qui n'ont pas pu être envoyés (relancer l'import pour réessayer) */
  failedFiles: string[]
  contacts: { added: number; skipped: number; updated: number }
  health: { added: number; skipped: number; updated: number }
  orders: { added: number; skipped: number }
  accounts: { added: number; skipped: number }
  birthdays: { added: number; skipped: number }
  subscriptions: { added: number; skipped: number }
}

/** Élément mis à la corbeille (récupérable 30 jours) */
export interface TrashItem {
  table: Table
  id: string
  title: string
  deletedAt: string
}

export const VaultContext = createContext<Vault | null>(null)

export function useVault() {
  const v = useContext(VaultContext)
  if (!v) throw new Error('useVault doit être utilisé dans <VaultProvider>')
  return v
}
