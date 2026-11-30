import { useEffect, useState } from 'react'
import { useVault } from '../context/vault-context'
import type { StoredFile } from '../types'
import Icon from './icon'

/** Déchiffre un document stocké dans l'appli et l'affiche dans une fenêtre. */
export default function FileViewer({ file, onClose }: { file: StoredFile; onClose: () => void }) {
  const { readFile } = useVault()
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let u: string | null = null
    readFile(file)
      .then((blob) => {
        u = URL.createObjectURL(blob)
        setUrl(u)
      })
      .catch((e) => {
        console.error(e)
        setFailed(true)
      })
    return () => {
      if (u) URL.revokeObjectURL(u)
    }
  }, [file, readFile])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const isImg = file.type.startsWith('image/')
  const isPdf = file.type === 'application/pdf'

  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-head">
          <strong className="ellipsis">{file.name}</strong>
          {url && (
            <a className="btn" href={url} download={file.name}>
              <Icon name="download" />
              <span>Télécharger</span>
            </a>
          )}
          <button className="btn btn-ghost" onClick={onClose} aria-label="Fermer">
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body preview">
          {failed ? (
            <p className="error">Impossible d'ouvrir le fichier.</p>
          ) : !url ? (
            <p className="muted">Déchiffrement…</p>
          ) : isImg ? (
            <img src={url} alt={file.name} />
          ) : isPdf ? (
            <iframe src={url} title={file.name} />
          ) : (
            <p className="muted">Pas d'aperçu pour ce type de fichier. Utilise « Télécharger ».</p>
          )}
        </div>
      </div>
    </div>
  )
}
