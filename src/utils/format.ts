export const fmtDate = (iso?: string) =>
  iso
    ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ''

export const fmtSize = (n: number) =>
  n < 1024 ? `${n} o` : n < 1048576 ? `${(n / 1024).toFixed(0)} Ko` : `${(n / 1048576).toFixed(1)} Mo`

export function daysUntil(isoDate: string) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  return Math.round((new Date(isoDate + 'T12:00:00').getTime() - today.getTime()) / 86400000)
}

export function dueLabel(d: number) {
  if (d < 0) return `dépassée depuis ${-d} j`
  if (d === 0) return "aujourd'hui"
  if (d === 1) return 'demain'
  if (d < 60) return `dans ${d} j`
  if (d < 730) return `dans ${Math.round(d / 30)} mois`
  return `dans ${Math.round(d / 365)} ans`
}

export const dueClass = (d: number) => (d < 0 ? 'due-late' : d <= 30 ? 'due-soon' : 'due-later')

export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

/** Accepte uniquement les liens Google Drive / Docs et iCloud Drive */
export function isDriveUrl(url: string) {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && ['drive.google.com', 'docs.google.com', 'www.icloud.com', 'icloud.com'].includes(u.hostname)
  } catch {
    return false
  }
}

/** « iCloud Drive » ou « Google Drive » selon le lien */
export const linkSource = (url: string) => (/icloud\.com/.test(url) ? 'iCloud Drive' : 'Google Drive')
