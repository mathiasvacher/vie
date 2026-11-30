import type { ContactGroup } from '../types'

export const CONTACT_GROUPS: { id: ContactGroup; color: string }[] = [
  { id: 'Urgence', color: '#d23b33' },
  { id: 'Santé', color: '#c8513f' },
  { id: 'Logement', color: '#b9772b' },
  { id: 'Administration', color: '#4a6fa5' },
  { id: 'Argent', color: '#2f7d5b' },
  { id: 'Travail', color: '#3d7fa6' },
  { id: 'Véhicule', color: '#5f7380' },
  { id: 'Services', color: '#7b5ea7' },
  { id: 'Autres', color: '#8a7f6c' },
]

export const groupColor = (g: ContactGroup) => CONTACT_GROUPS.find((x) => x.id === g)?.color ?? '#8a7f6c'
