import { useState } from 'react'
import FileViewer from '../components/file-viewer'
import Icon from '../components/icon'
import PinnedCard from '../components/pinned/pinned-card'
import { usePins, type PinnedDoc } from '../hooks/use-pins'
import type { StoredFile } from '../types'

export default function PinnedPage() {
  const { pinned, togglePin } = usePins()
  const [open, setOpen] = useState<StoredFile | null>(null)
  const openFile = (d: PinnedDoc) => d.file.kind === 'file' && setOpen(d.file)

  return (
    <>
      <h1 className="page-title">Documents importants</h1>
      <p className="muted page-sub">Tes papiers essentiels, à portée de main. Un appui pour les ouvrir.</p>
      <a className="tile emergency-link section" href="#/urgence">
        <Icon name="sos" />
        <span>
          <b>En cas d'urgence</b>
          <br />
          <span className="muted small">Groupe sanguin, allergies, personnes à prévenir</span>
        </span>
      </a>

      {pinned.length ? (
        <div className="pinned-grid section">
          {pinned.map((d) => (
            <div key={d.entry.id + d.file.id} className="pinned-wrap">
              <PinnedCard doc={d} onOpenFile={openFile} />
              <button className="btn btn-ghost icon-btn unpin" onClick={() => togglePin(d.entry, d.file.id)} aria-label={`Retirer ${d.file.name}`}>
                <Icon name="x" size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty section">
          <p>Aucun document épinglé.</p>
        </div>
      )}

      <p className="muted small section">
        Pour en ajouter : ouvre un document (ex. Identité → Passeport) et touche l'étoile ★ en haut à droite du fichier.
      </p>
      {open && <FileViewer file={open} onClose={() => setOpen(null)} />}
    </>
  )
}
