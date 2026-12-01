import { useState } from 'react'
import Icon from '../components/icon'
import { useVault, type ImportFile, type ImportResult } from '../context/vault-context'
import { toast } from '../utils/toast'

export default function ImportPage() {
  const { importData, birthdaysAvailable, subsAvailable, contactsAvailable, healthAvailable, ordersAvailable, accountsAvailable } = useVault()
  const [data, setData] = useState<ImportFile | null>(null)
  const [fileName, setFileName] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)

  const pick = async (f: File | undefined) => {
    setErr('')
    setResult(null)
    if (!f) return
    try {
      const json = JSON.parse(await f.text()) as ImportFile
      if (json.version !== 1) throw new Error('Format de fichier inconnu.')
      setData(json)
      setFileName(f.name)
    } catch (e) {
      setData(null)
      setErr('Fichier illisible : ' + (e as Error).message)
    }
  }

  const run = async () => {
    if (!data) return
    setBusy('Import…')
    try {
      const r = await importData(data, setBusy)
      setResult(r)
      setData(null)
      toast('Import terminé')
    } catch (e) {
      setErr("L'import s'est interrompu : " + (e as Error).message + ". Relance-le : les éléments déjà importés ne seront pas dupliqués.")
    }
    setBusy(null)
  }

  return (
    <>
      <h1 className="page-title">Importer</h1>
      <p className="muted page-sub">
        Ajoute d'un coup des documents, anniversaires et abonnements depuis un fichier préparé sur ton Mac. Tout est chiffré sur cet
        appareil pendant l'import. Les éléments déjà présents sont ignorés.
      </p>

      <div className="tile pad stack section">
        <label className="btn file-pick">
          <Icon name="upload" />
          <span>{fileName || 'Choisir le fichier .json'}</span>
          <input type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </label>

        {data && (
          <>
            <ul className="import-summary">
              <li>
                <b>{data.entries?.length ?? 0}</b> documents
              </li>
              <li>
                <b>{data.birthdays?.length ?? 0}</b> anniversaires{!birthdaysAvailable && ' (table non créée : ignorés)'}
              </li>
              <li>
                <b>{data.subscriptions?.length ?? 0}</b> abonnements{!subsAvailable && ' (table non créée : ignorés)'}
              </li>
              <li>
                <b>{data.contacts?.length ?? 0}</b> contacts{!contactsAvailable && ' (table non créée : ignorés)'}
              </li>
              <li>
                <b>{data.health?.length ?? 0}</b> éléments de suivi médical{!healthAvailable && ' (table non créée : ignorés)'}
              </li>
              <li>
                <b>{data.orders?.length ?? 0}</b> commandes{!ordersAvailable && ' (table non créée : ignorées)'}
              </li>
              <li>
                <b>{data.accounts?.length ?? 0}</b> comptes{!accountsAvailable && ' (table non créée : ignorés)'}
              </li>
            </ul>
            <button className="btn btn-primary align-start" onClick={run} disabled={!!busy}>
              {busy ?? 'Importer et chiffrer'}
            </button>
          </>
        )}

        {result && (
          <p>
            ✅ Ajoutés : {result.entries.added} documents, {result.birthdays.added} anniversaires, {result.subscriptions.added} abonnements,{' '}
            {result.contacts.added} contacts, {result.health.added} éléments médicaux, {result.orders.added} commandes, {result.accounts.added} comptes.
            {result.entries.updated > 0 && ` ${result.entries.updated} documents existants complétés.`}
            {result.health.updated > 0 && ` ${result.health.updated} infos médicales complétées.`}
            {result.contacts.updated > 0 && ` ${result.contacts.updated} contacts complétés.`}
            {(() => {
              const s =
                result.entries.skipped + result.birthdays.skipped + result.subscriptions.skipped + result.contacts.skipped + result.health.skipped + result.orders.skipped + result.accounts.skipped
              return s > 0 ? ` ${s} déjà présents ou ignorés.` : ''
            })()}
          </p>
        )}
        {result && result.failedFiles.length > 0 && (
          <p className="warn">
            {result.failedFiles.length} document{result.failedFiles.length > 1 ? 's' : ''} n'
            {result.failedFiles.length > 1 ? 'ont' : 'a'} pas pu être envoyé{result.failedFiles.length > 1 ? 's' : ''} (
            {result.failedFiles.join(', ')}). Relance l'import plus tard pour réessayer : le reste est bien enregistré.
          </p>
        )}
        {err && <p className="error">{err}</p>}
      </div>
      <p className="muted small section">
        Une fois l'import terminé, supprime le fichier .json de ton Mac : il contient tes informations en clair.
      </p>
    </>
  )
}
