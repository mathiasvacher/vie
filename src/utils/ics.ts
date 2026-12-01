// Génération de fichiers .ics : ouverts sur iPhone ou Mac, ils s'ajoutent au Calendrier
// avec leurs rappels (notifications de l'appareil, sans serveur).
import type { Birthday, Entry, HealthItem } from '../types'

export interface IcsEvent {
  uid: string
  title: string
  /** AAAA-MM-JJ */
  date: string
  /** HH:MM : sinon événement sur la journée entière */
  time?: string
  durationMin?: number
  description?: string
  location?: string
  yearly?: boolean
  /** répétition chaque mois, le jour de `date` */
  monthly?: boolean
  /** lien ouvert depuis le Calendrier */
  url?: string
  /** rappels en minutes avant le début (journée entière : avant minuit) */
  alarms?: number[]
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')
const d8 = (iso: string) => iso.replace(/-/g, '')
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

/** Replie les lignes à 75 octets environ (norme iCalendar) */
const fold = (line: string) => line.match(/.{1,70}/gu)?.join('\r\n ') ?? line

export function buildIcs(events: IcsEvent[]) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vie//vie.mathiasvacher.fr//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid}@vie.mathiasvacher.fr`, `DTSTAMP:${stamp()}`, `SUMMARY:${esc(e.title)}`)
    if (e.time) {
      const [h, m] = e.time.split(':').map(Number)
      const start = `${d8(e.date)}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`
      const endD = new Date(`${e.date}T${e.time}:00`)
      endD.setMinutes(endD.getMinutes() + (e.durationMin ?? 60))
      const end = `${endD.getFullYear()}${String(endD.getMonth() + 1).padStart(2, '0')}${String(endD.getDate()).padStart(2, '0')}T${String(endD.getHours()).padStart(2, '0')}${String(endD.getMinutes()).padStart(2, '0')}00`
      lines.push(`DTSTART;TZID=Europe/Paris:${start}`, `DTEND;TZID=Europe/Paris:${end}`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d8(e.date)}`, `DTEND;VALUE=DATE:${addDays(e.date, 1)}`, 'TRANSP:TRANSPARENT')
    }
    if (e.yearly) lines.push('RRULE:FREQ=YEARLY')
    if (e.monthly) lines.push('RRULE:FREQ=MONTHLY')
    if (e.url) lines.push(`URL:${e.url}`)
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`)
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`)
    for (const a of e.alarms ?? []) {
      // a < 0 : rappel après minuit le jour même (ex. -540 = 9 h)
      const trig = a >= 0 ? `-PT${a}M` : `PT${-a}M`
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${trig}`, 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n')
}

export function downloadIcs(name: string, events: IcsEvent[]) {
  const blob = new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'vie'}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const DAY = 24 * 60

export const deadlineEvent = (e: Entry): IcsEvent => ({
  uid: 'echeance-' + e.id,
  title: `⏰ ${e.title}`,
  date: e.expires,
  description: `Échéance enregistrée dans Vie.${e.notes ? '\n\n' + e.notes : ''}`,
  // 30 jours avant, 7 jours avant, puis le jour même à 9 h
  alarms: [30 * DAY - 9 * 60, 7 * DAY - 9 * 60, -9 * 60],
})

export function birthdayEvent(b: Birthday): IcsEvent {
  const y = b.year ?? 2000
  return {
    uid: 'anniv-' + b.id,
    title: `🎂 ${b.name}`,
    date: `${y}-${String(b.month).padStart(2, '0')}-${String(b.day).padStart(2, '0')}`,
    yearly: true,
    description: b.notes || '',
    alarms: [DAY - 9 * 60, -9 * 60],
  }
}

export function healthEvent(h: HealthItem): IcsEvent | null {
  if (h.kind === 'appointment' && h.date)
    return {
      uid: 'rdv-' + h.id,
      title: `🩺 ${h.title}${h.who ? ' — ' + h.who : ''}`,
      date: h.date,
      time: h.time || undefined,
      location: h.who,
      description: h.notes || '',
      alarms: h.time ? [DAY, 120] : [DAY - 9 * 60, -8 * 60],
    }
  if (h.kind === 'vaccine' && h.next)
    return { uid: 'vaccin-' + h.id, title: `💉 Rappel ${h.title}`, date: h.next, description: h.notes || '', alarms: [30 * DAY - 9 * 60, -9 * 60] }
  return null
}

/** Rappel mensuel « mettre à jour mes soldes » : le `day` de chaque mois à 19 h */
export function balancesReminder(day = 1): IcsEvent {
  const d = new Date()
  const start = new Date(d.getFullYear(), d.getMonth() + (d.getDate() > day ? 1 : 0), day)
  const iso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
  return {
    uid: 'rappel-soldes',
    title: '💶 Mettre à jour mes soldes',
    date: iso,
    time: '19:00',
    durationMin: 10,
    monthly: true,
    url: 'https://vie.mathiasvacher.fr/#/finances',
    description: 'Ouvre Vie → Comptes → Mettre à jour, et saisis le solde de chaque compte.\nhttps://vie.mathiasvacher.fr/#/finances',
    alarms: [0],
  }
}
