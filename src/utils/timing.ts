// Mesure des étapes du déverrouillage (affichée dans Réglages, gardée sur l'appareil)
const KEY = 'vie-timing'
const t0 = performance.now()
const marks: Record<string, number> = {}

export function mark(name: string) {
  marks[name] = Math.round(performance.now() - t0)
}

export function saveTiming() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: new Date().toISOString(), marks }))
  } catch {
    /* rien */
  }
}

export function lastTiming(): { at: string; marks: Record<string, number> } | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null')
  } catch {
    return null
  }
}
