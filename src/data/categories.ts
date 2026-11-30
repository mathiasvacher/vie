import type { CategoryId } from '../types'

export interface Category {
  id: CategoryId
  label: string
  color: string
}

// Calquées sur le dossier Drive « Documents administratifs »
export const CATEGORIES: Category[] = [
  { id: 'sante', label: 'Santé', color: '#c8513f' },
  { id: 'identite', label: 'Identité', color: '#5a63b8' },
  { id: 'banque', label: 'Banque', color: '#2f7d5b' },
  { id: 'impots', label: 'Impôts', color: '#a2572e' },
  { id: 'revenus', label: 'Revenus', color: '#3f8a8a' },
  { id: 'travail', label: 'Travail', color: '#3d7fa6' },
  { id: 'logement', label: 'Logement', color: '#b9772b' },
  { id: 'vehicule', label: 'Permis & voiture', color: '#5f7380' },
  { id: 'diplomes', label: 'Diplômes', color: '#7b5ea7' },
  { id: 'abonnements', label: 'Abonnements', color: '#b0477a' },
  { id: 'achats', label: 'Achats', color: '#8c7a2f' },
  { id: 'citoyennete', label: 'Vie citoyenne', color: '#4a6fa5' },
  { id: 'voyages', label: 'Voyages', color: '#2a9d8f' },
  { id: 'autres', label: 'Autres', color: '#8a7f6c' },
]

export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>

export const isCategory = (v: string | undefined): v is CategoryId => !!v && v in CAT
