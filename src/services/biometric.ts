// Déverrouillage par Face ID / Touch ID grâce aux passkeys (WebAuthn + extension PRF).
//
// Principe : la passkey, protégée par la biométrie de l'appareil, produit un secret (PRF)
// qui n'existe que sur cet appareil. Ce secret chiffre la clé du coffre, et le résultat
// est stocké UNIQUEMENT dans ce navigateur. Rien n'est envoyé au serveur.
// La phrase secrète reste toujours utilisable.

import { fromB64, toB64 } from './crypto'

const storeKey = (userId: string) => `vie-faceid:${userId}`

interface Stored {
  credId: string
  salt: string
  iv: string
  wrapped: string
}

const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n))

export async function biometricAvailable() {
  try {
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

export const biometricEnrolled = (userId: string) => !!localStorage.getItem(storeKey(userId))

export const disableBiometric = (userId: string) => localStorage.removeItem(storeKey(userId))

type PrfResults = { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } }

async function prfKey(output: ArrayBuffer) {
  return crypto.subtle.importKey('raw', output, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

async function getPrf(credId: Uint8Array<ArrayBuffer>, salt: Uint8Array<ArrayBuffer>) {
  const cred = (await navigator.credentials.get({
    publicKey: {
      challenge: rnd(32),
      allowCredentials: [{ type: 'public-key', id: credId }],
      userVerification: 'required',
      timeout: 60_000,
      extensions: { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null
  const out = (cred?.getClientExtensionResults() as PrfResults | undefined)?.prf?.results?.first
  if (!out) throw new Error("Cet appareil ne permet pas encore le déverrouillage biométrique pour les sites web (iOS 18 / macOS 15 minimum).")
  return out
}

/** Active Face ID : crée une passkey et y protège la clé brute du coffre. */
export async function enrollBiometric(userId: string, rawKey: Uint8Array<ArrayBuffer>) {
  const salt = rnd(32)
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: rnd(32),
      rp: { name: 'Vie' },
      user: { id: rnd(16), name: 'Vie — coffre personnel', displayName: 'Vie' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' },
      timeout: 60_000,
      extensions: { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null
  if (!cred) throw new Error('Création annulée.')
  const credId = new Uint8Array(cred.rawId)
  const res = cred.getClientExtensionResults() as PrfResults
  if (res.prf?.enabled === false) throw new Error("Ce navigateur ne permet pas le déverrouillage biométrique pour les sites web.")
  // Certains appareils ne renvoient le secret qu'à l'authentification : on le redemande
  const out = res.prf?.results?.first ?? (await getPrf(credId, salt))
  const iv = rnd(12)
  const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await prfKey(out), rawKey)
  const s: Stored = { credId: toB64(credId), salt: toB64(salt), iv: toB64(iv), wrapped: toB64(wrapped) }
  localStorage.setItem(storeKey(userId), JSON.stringify(s))
}

/** Déverrouille : Face ID → clé brute du coffre. */
export async function unlockBiometric(userId: string) {
  const raw = localStorage.getItem(storeKey(userId))
  if (!raw) throw new Error('Face ID n’est pas activé sur cet appareil.')
  const s = JSON.parse(raw) as Stored
  const out = await getPrf(fromB64(s.credId), fromB64(s.salt))
  const key = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(s.iv) }, await prfKey(out), fromB64(s.wrapped))
  return new Uint8Array(key)
}
