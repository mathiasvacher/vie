// Chiffrement côté navigateur (WebCrypto) : AES-GCM 256, clé dérivée
// de la phrase secrète par PBKDF2-SHA256. La clé ne quitte jamais l'appareil.

const enc = new TextEncoder()
const dec = new TextDecoder()
export const ITERATIONS = 600_000

export function toB64(buf: ArrayBuffer | Uint8Array): string {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}

export function fromB64(str: string): Uint8Array<ArrayBuffer> {
  const s = atob(str)
  const b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  return b
}

export const newSalt = () => toB64(crypto.getRandomValues(new Uint8Array(16)))

export async function deriveKey(passphrase: string, saltB64: string, iterations = ITERATIONS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(saltB64), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Octets bruts de la clé (identiques à deriveKey) : servent à activer Face ID */
export async function deriveKeyBits(passphrase: string, saltB64: string, iterations = ITERATIONS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromB64(saltB64), iterations, hash: 'SHA-256' }, base, 256)
  return new Uint8Array(bits)
}

export const importRawKey = (raw: Uint8Array<ArrayBuffer>) =>
  crypto.subtle.importKey('raw', raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

export interface Sealed {
  iv: string
  data: string
}

export async function encryptJSON(key: CryptoKey, obj: unknown): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)))
  return { iv: toB64(iv), data: toB64(ct) }
}

export async function decryptJSON<T>(key: CryptoKey, { iv, data }: Sealed): Promise<T> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(data))
  return JSON.parse(dec.decode(pt)) as T
}

/** Fichiers : [iv (12 octets) | texte chiffré] */
export async function encryptBytes(key: CryptoKey, buf: ArrayBuffer): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf)
  const out = new Uint8Array(12 + ct.byteLength)
  out.set(iv, 0)
  out.set(new Uint8Array(ct), 12)
  return out
}

export async function decryptBytes(key: CryptoKey, buf: ArrayBuffer | Uint8Array): Promise<ArrayBuffer> {
  const b = new Uint8Array(buf)
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))
}

const CHECK = 'vie-ok'

export const makeCheck = (key: CryptoKey) => encryptJSON(key, CHECK)

export async function verifyCheck(key: CryptoKey, iv: string, data: string) {
  try {
    return (await decryptJSON<string>(key, { iv, data })) === CHECK
  } catch {
    return false
  }
}
