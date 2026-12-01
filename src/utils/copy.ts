import { toast } from './toast'

/** Copie un texte dans le presse-papier (IBAN, n° de sécu…) */
export async function copy(text: string, label = 'Copié') {
  try {
    await navigator.clipboard.writeText(text)
    toast(`${label} ✓`)
  } catch {
    // Repli pour les navigateurs qui refusent l'accès au presse-papier
    const t = document.createElement('textarea')
    t.value = text
    t.style.position = 'fixed'
    t.style.opacity = '0'
    document.body.appendChild(t)
    t.select()
    document.execCommand('copy')
    t.remove()
    toast(`${label} ✓`)
  }
}
