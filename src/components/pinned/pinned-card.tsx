import type { PinnedDoc } from '../../hooks/use-pins'
import { CAT } from '../../data/categories'
import Icon from '../icon'

/** Carte d'un document important : un appui l'ouvre directement */
export default function PinnedCard({ doc, onOpenFile, compact }: { doc: PinnedDoc; onOpenFile: (d: PinnedDoc) => void; compact?: boolean }) {
  const { file, entry } = doc
  const c = CAT[entry.category] ?? CAT.autres
  const style = { '--cat': c.color } as React.CSSProperties
  const body = (
    <>
      <span className="pinned-icon">
        <Icon name={c.id} size={compact ? 22 : 28} />
      </span>
      <span className="pinned-name">{file.name}</span>
      {!compact && <span className="pinned-sub">{entry.title}</span>}
    </>
  )
  return file.kind === 'drive' ? (
    <a className={`tile pinned-card${compact ? ' compact' : ''}`} href={file.url} target="_blank" rel="noopener noreferrer" style={style}>
      {body}
    </a>
  ) : (
    <button className={`tile pinned-card${compact ? ' compact' : ''}`} onClick={() => onOpenFile(doc)} style={style}>
      {body}
    </button>
  )
}
