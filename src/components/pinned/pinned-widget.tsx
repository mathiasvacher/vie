import { useState } from 'react'
import { usePins, type PinnedDoc } from '../../hooks/use-pins'
import type { StoredFile } from '../../types'
import FileViewer from '../file-viewer'
import Icon from '../icon'
import PinnedCard from './pinned-card'

/** Widget d'accès rapide aux documents importants (accueil) */
export default function PinnedWidget() {
  const { pinned } = usePins()
  const [open, setOpen] = useState<StoredFile | null>(null)
  const openFile = (d: PinnedDoc) => d.file.kind === 'file' && setOpen(d.file)

  return (
    <section className="tile widget pinned-widget">
      <div className="widget-head">
        <span className="eyebrow">
          <Icon name="star" size={12} /> Documents importants
        </span>
        <a className="link small" href="#/importants">
          Tout voir
        </a>
      </div>
      {pinned.length ? (
        <div className="pinned-row">
          {pinned.map((d) => (
            <PinnedCard key={d.entry.id + d.file.id} doc={d} onOpenFile={openFile} compact />
          ))}
        </div>
      ) : (
        <p className="muted small">Ouvre un document et touche ★ sur un fichier pour l'épingler ici.</p>
      )}
      {open && <FileViewer file={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
