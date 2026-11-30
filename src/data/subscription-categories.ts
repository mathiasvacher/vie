import type { SubCategory } from '../types'

export const SUB_CATS: Record<SubCategory, string> = {
  'Logement': '#B9772B',
  'Énergie': '#E8962E',
  'Internet & mobile': '#3B82F6',
  'Cloud & tech': '#7C6CF2',
  'Assurance': '#1FA37A',
  'Transport': '#E5534B',
  'Streaming': '#D9467A',
  'Santé': '#14A3B8',
  'Autre': '#8A94A6',
}

export const SUB_CAT_NAMES = Object.keys(SUB_CATS) as SubCategory[]

export const FREQ: Record<number, string> = {
  1: 'Mensuel',
  2: 'Tous les 2 mois',
  3: 'Trimestriel',
  6: 'Semestriel',
  12: 'Annuel',
}
