export type CategoryId =
  | 'sante' | 'identite' | 'banque' | 'impots' | 'revenus' | 'travail' | 'logement'
  | 'vehicule' | 'diplomes' | 'abonnements' | 'achats' | 'citoyennete' | 'voyages' | 'autres'

/** Document stocké chiffré dans l'appli (Supabase Storage) */
export interface StoredFile {
  kind: 'file'
  id: string
  path: string
  name: string
  type: string
  size: number
  /** mots-clés du document (pour la recherche) */
  keywords?: string[]
  /** épinglé dans « Documents importants » */
  pinned?: boolean
}

/** Document laissé sur Google Drive, référencé par lien */
export interface DriveLink {
  kind: 'drive'
  id: string
  url: string
  name: string
  /** mots-clés du document (pour la recherche) */
  keywords?: string[]
  /** épinglé dans « Documents importants » */
  pinned?: boolean
}

export type Attachment = StoredFile | DriveLink

export interface Field {
  label: string
  value: string
}

/** Contenu d'une fiche : tout ceci est chiffré avant l'envoi */
export interface EntryPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  category: CategoryId
  /** sous-catégorie libre (ex. Travail → Fluid Topics) */
  subcategory?: string
  title: string
  date: string
  expires: string
  tags: string[]
  fields: Field[]
  notes: string
  files: Attachment[]
  /** identifiant stable pour éviter les doublons lors d'un import */
  importKey?: string
}

export interface Entry extends EntryPayload {
  id: string
  created_at: string
  updated_at: string
}

/** Ligne telle que stockée côté serveur (illisible sans la clé) */
export interface EncryptedRow {
  id: string
  iv: string
  data: string
  created_at: string
  updated_at: string
}

export interface VaultProfile {
  salt: string
  iterations: number
  check_iv: string
  check_data: string
}

export interface VaultUser {
  id: string
  email?: string
}

export type SubCategory =
  | 'Logement' | 'Énergie' | 'Internet & mobile' | 'Cloud & tech' | 'Assurance' | 'Transport' | 'Streaming' | 'Santé' | 'Autre'

/** Abonnement / prélèvement récurrent : chiffré comme les fiches */
export interface SubscriptionPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  name: string
  amount: number
  /** jour du mois du prélèvement (1–31) */
  day: number
  /** fréquence en mois : 1, 2, 3, 6, 12 */
  every: number
  category: SubCategory
  /** « AAAA-MM » d'un mois de prélèvement, pour les fréquences > 1 mois */
  anchor: string | null
  notes?: string
}

export interface Subscription extends SubscriptionPayload {
  id: string
  created_at: string
  updated_at: string
}

/** Anniversaire : chiffré comme les fiches */
export interface BirthdayPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  name: string
  day: number
  /** 1–12 */
  month: number
  year?: number | null
  notes?: string
  importKey?: string
}

export interface Birthday extends BirthdayPayload {
  id: string
  created_at: string
  updated_at: string
}

export type ContactGroup = 'Urgence' | 'Santé' | 'Logement' | 'Administration' | 'Argent' | 'Travail' | 'Véhicule' | 'Services' | 'Autres'

/** Contact utile : chiffré comme les fiches */
export interface ContactPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  name: string
  role: string
  group: ContactGroup
  phones: string[]
  emails: string[]
  address: string
  notes: string
  importKey?: string
}

export interface Contact extends ContactPayload {
  id: string
  created_at: string
  updated_at: string
}

export type HealthKind = 'appointment' | 'vaccine' | 'treatment' | 'info'

/** Élément du suivi médical : chiffré comme les fiches */
export interface HealthPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  kind: HealthKind
  /** rendez-vous : motif · vaccin : nom · traitement : médicament · info : intitulé */
  title: string
  /** rendez-vous : date du rdv · vaccin : date de l'injection · traitement : début */
  date: string
  /** rendez-vous : heure « HH:MM » */
  time?: string
  /** praticien ou lieu */
  who?: string
  /** vaccin : prochain rappel · traitement : fin */
  next?: string
  /** info : valeur (ex. groupe sanguin) · traitement : posologie */
  value?: string
  notes?: string
  importKey?: string
}

export interface HealthItem extends HealthPayload {
  id: string
  created_at: string
  updated_at: string
}

/** En cours → Reçue → (Gardée) ou À renvoyer → Renvoyée → Remboursée */
export type OrderStatus = 'ordered' | 'received' | 'to_return' | 'returned' | 'refunded' | 'done'

export interface OrderItem {
  name: string
  done: boolean
  amount?: number | null
}

/** Commande en ligne : chiffrée comme les fiches */
export interface OrderPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  merchant: string
  amount: number | null
  status: OrderStatus
  items: OrderItem[]
  /** compte / email utilisé (ex. inutile.mv) */
  account?: string
  notes?: string
  /** date de la commande (AAAA-MM-JJ) */
  date?: string
  /** lien de suivi du colis */
  tracking?: string
  /** date de livraison estimée (AAAA-MM-JJ) */
  eta?: string
  importKey?: string
}

export interface Order extends OrderPayload {
  id: string
  created_at: string
  updated_at: string
}

export type AccountKind = 'courant' | 'epargne' | 'investissement' | 'autre'

export interface BalancePoint {
  /** AAAA-MM-JJ */
  date: string
  amount: number
  note?: string
}

/** Compte / endroit où il y a de l'argent, avec l'historique de ses soldes : chiffré */
export interface AccountPayload {
  /** mis à la corbeille le (ISO) */
  deletedAt?: string
  name: string
  kind: AccountKind
  institution?: string
  color?: string
  notes?: string
  history: BalancePoint[]
  archived?: boolean
  importKey?: string
}

export interface Account extends AccountPayload {
  id: string
  created_at: string
  updated_at: string
}
