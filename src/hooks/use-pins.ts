import { useVault } from '../context/vault-context'
import type { Attachment, Entry } from '../types'
import { toast } from '../utils/toast'

export interface PinnedDoc {
  file: Attachment
  entry: Entry
}

/** Documents épinglés (« Documents importants ») et bascule de l'épinglage */
export function usePins() {
  const { entries, saveEntry } = useVault()

  // Ordre : identité, permis, santé, puis le reste
  const rank: Record<string, number> = { identite: 0, vehicule: 1, sante: 2 }
  const pinned: PinnedDoc[] = entries
    .flatMap((entry) => entry.files.filter((f) => f.pinned).map((file) => ({ file, entry })))
    .sort((a, b) => (rank[a.entry.category] ?? 9) - (rank[b.entry.category] ?? 9) || a.entry.title.localeCompare(b.entry.title, 'fr') || a.file.name.localeCompare(b.file.name, 'fr'))

  const togglePin = async (entry: Entry, fileId: string) => {
    const { id, created_at, updated_at, files, ...payload } = entry
    void id
    void created_at
    void updated_at
    const kept = files.map((f) => (f.id === fileId ? { ...f, pinned: !f.pinned } : f))
    const now = kept.find((f) => f.id === fileId)?.pinned
    try {
      await saveEntry({ existing: entry, payload, kept, newFiles: [] })
      toast(now ? 'Ajouté aux documents importants' : 'Retiré des documents importants')
    } catch (e) {
      toast('Impossible : ' + (e as Error).message, 'error')
    }
  }

  return { pinned, togglePin }
}
