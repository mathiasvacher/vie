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

// Safari exige que chaque appel Face ID parte directement d'un appui sur un bouton :
// l'activation se fait donc en étapes, chacune déclenchée par un appui.

export interface PendingPasskey {
  credId: Uint8Array<ArrayBuffer>
  salt: Uint8Array<ArrayBuffer>
  /** secret PRF, si l'appareil le renvoie dès la création */
  prf: ArrayBuffer | null
}

/** Étape 1 (appui sur un bouton) : crée la passkey protégée par Face ID. */
export async function createPasskey(): Promise<PendingPasskey> {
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
  const res = cred.getClientExtensionResults() as PrfResults
  if (res.prf?.enabled === false) throw new Error('Ce navigateur ne permet pas le déverrouillage biométrique pour les sites web.')
  return { credId: new Uint8Array(cred.rawId), salt, prf: res.prf?.results?.first ?? null }
}

/** Étape 2, si besoin (nouvel appui) : récupère le secret PRF en utilisant la passkey. */
export const confirmPasskey = async (p: PendingPasskey): Promise<PendingPasskey> => ({ ...p, prf: await getPrf(p.credId, p.salt) })

/** Dernière étape : protège la clé brute du coffre avec le secret PRF et l'enregistre sur cet appareil. */
export async function savePasskey(userId: string, p: PendingPasskey, rawKey: Uint8Array<ArrayBuffer>) {
  if (!p.prf) throw new Error('Secret Face ID manquant.')
  const iv = rnd(12)
  const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await prfKey(p.prf), rawKey)
  const s: Stored = { credId: toB64(p.credId), salt: toB64(p.salt), iv: toB64(iv), wrapped: toB64(wrapped) }
  localStorage.setItem(storeKey(userId), JSON.stringify(s))
}

/** Message lisible pour les erreurs WebAuthn */
export function bioError(e: unknown) {
  const err = e as Error
  if (err?.name === 'NotAllowedError') return 'Face ID a été annulé ou a expiré. Réessaie en appuyant sur le bouton.'
  if (err?.name === 'InvalidStateError') return 'Une passkey Vie existe déjà sur cet appareil : réessaie, ou supprime-la dans Réglages › Mots de passe.'
  if (err?.name === 'NotSupportedError') return 'Cet appareil ne permet pas Face ID pour les sites web.'
  return err?.message || String(e)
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
