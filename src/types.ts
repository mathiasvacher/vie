export type CategoryId =
  | 'sante' | 'identite' | 'banque' | 'impots' | 'revenus' | 'travail' | 'logement'
  | 'vehicule' | 'diplomes' | 'abonnements' | 'achats' | 'citoyennete' | 'autres'

/** Document stocké chiffré dans l'appli (Supabase Storage) */
export interface StoredFile {
  kind: 'file'
  id: string
  path: string
  name: string
  type: string
  size: number
}

/** Document laissé sur Google Drive, référencé par lien */
export interface DriveLink {
  kind: 'drive'
  id: string
  url: string
  name: string
}

export type Attachment = StoredFile | DriveLink

export interface Field {
  label: string
  value: string
}

/** Contenu d'une fiche : tout ceci est chiffré avant l'envoi */
export interface EntryPayload {
  category: CategoryId
  title: string
  date: string
  expires: string
  tags: string[]
  fields: Field[]
  notes: string
  files: Attachment[]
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
