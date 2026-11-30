// « Rester déverrouillé sur cet appareil » : la clé du coffre est gardée dans le
// navigateur sous forme de CryptoKey NON EXTRACTIBLE (utilisable par l'appli, mais
// ses octets ne peuvent pas être lus ni copiés). Elle ne quitte jamais l'appareil.

const PREF = 'vie-stay-unlocked'

/** Activé par défaut */
export const stayUnlocked = () => localStorage.getItem(PREF) !== '0'
export const setStayUnlocked = (on: boolean) => localStorage.setItem(PREF, on ? '1' : '0')

function keyDb<T>(mode: IDBTransactionMode, run: (st: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('vie-keys', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('k')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('k', mode)
      const r = run(tx.objectStore('k'))
      r.onsuccess = () => resolve(r.result as T)
      r.onerror = () => reject(r.error)
      tx.oncomplete = () => db.close()
    }
  })
}

export async function saveKey(userId: string, key: CryptoKey) {
  if (key.extractable) return // par sécurité, on ne garde que des clés non extractibles
  try {
    await keyDb('readwrite', (st) => st.put(key, userId))
  } catch (e) {
    console.warn('Clé non gardée', e)
  }
}

export async function loadKey(userId: string): Promise<CryptoKey | null> {
  try {
    return (await keyDb<CryptoKey | undefined>('readonly', (st) => st.get(userId))) ?? null
  } catch {
    return null
  }
}

export async function clearKey(userId: string) {
  try {
    await keyDb('readwrite', (st) => st.delete(userId))
  } catch {
    /* rien */
  }
}
