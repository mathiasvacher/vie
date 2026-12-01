import { useState } from 'react'
import CatIcon from '../components/cat-icon'
import FileViewer from '../components/file-viewer'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { CAT } from '../data/categories'
import { go } from '../hooks/use-hash-route'
import type { StoredFile } from '../types'
import { daysUntil, dueClass, dueLabel, fmtDate, fmtSize, linkSource } from '../utils/format'
import { toast } from '../utils/toast'
import { deadlineEvent, downloadIcs } from '../utils/ics'
import { usePins } from '../hooks/use-pins'
import CopyButton from '../components/copy-button'

export default function EntryPage({ id }: { id: string }) {
  const { entries, deleteEntry } = useVault()
  const [open, setOpen] = useState<StoredFile | null>(null)
  const { togglePin } = usePins()
  const e = entries.find((x) => x.id === id)

  if (!e)
    return (
      <>
        <p className="muted">Document introuvable.</p>
        <a href="#/" className="link">
          Retour
        </a>
      </>
    )

  const c = CAT[e.category] ?? CAT.autres
  const due = e.expires ? daysUntil(e.expires) : null

  const remove = async () => {
    if (!confirm(`Mettre « ${e.title} » à la corbeille ? Tu pourras le restaurer pendant 30 jours.`)) return
    try {
      await deleteEntry(e)
      toast('Document mis à la corbeille')
      go('/c/' + c.id)
    } catch (err) {
      console.error(err)
      toast('Suppression impossible : ' + (err as Error).message, 'error')
    }
  }

  return (
    <>
      <a className="back" href={`#/c/${c.id}`}>
        <Icon name="back" />
        <span>{c.label}</span>
      </a>
      <article className="detail">
        <header className="detail-head">
          <CatIcon id={c.id} large />
          <div className="detail-title">
            <h1>{e.title}</h1>
            <p className="muted">
              {e.subcategory ? `${c.label} › ${e.subcategory}` : c.label}
              {e.date && ` · ${fmtDate(e.date)}`}
            </p>
          </div>
          <div className="detail-actions">
            <a className="btn" href={`#/modifier/${e.id}`}>
              <Icon name="edit" />
              <span>Modifier</span>
            </a>
            <button className="btn btn-danger-ghost" onClick={remove} aria-label="Supprimer">
              <Icon name="trash" />
            </button>
          </div>
        </header>

        {due !== null && (
          <div className={`tile pad due-box ${dueClass(due)}`}>
            <Icon name="clock" />
            <span>
              <strong>Échéance : {fmtDate(e.expires)}</strong> ({dueLabel(due)})
            </span>
            <button className="btn btn-ghost cal-btn" onClick={() => downloadIcs(`echeance-${e.title}`, [deadlineEvent(e)])}>
              <Icon name="calendar" />
              <span>Ajouter au calendrier</span>
            </button>
          </div>
        )}

        {e.fields.length > 0 && (
          <dl className="tile fields">
            {e.fields.map((f, i) => (
              <div key={i} className="field-copy">
                <dt>{f.label}</dt>
                <dd>
                  <span>{f.value}</span>
                  {f.value && <CopyButton value={f.value} label={f.label} />}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {e.notes && <div className="tile pad notes">{e.notes}</div>}

        {e.files.length > 0 && (
          <section className="section">
            <div className="section-head">
              <h2>Fichiers</h2>
            </div>
            <div className="doc-grid">
              {e.files.map((f) => {
                const ext = (f.kind === 'file' ? f.type : '').split('/')[1] ?? ''
                const icloud = f.kind === 'drive' && linkSource(f.url) === 'iCloud Drive'
                const label = f.kind === 'drive' ? linkSource(f.url) : ext === 'pdf' ? 'PDF' : f.type.startsWith('image/') ? 'Image' : 'Fichier'
                const inner = (
                  <>
                    <span className={`doc-thumb${icloud ? ' icloud' : f.kind === 'drive' ? ' drive' : ''}`}>
                      <Icon name={icloud ? 'cloud' : f.kind === 'drive' ? 'drive' : 'file'} size={34} />
                      <span className="doc-count">{label}</span>
                      <span
                        role="button"
                        tabIndex={0}
                        className={`pin-btn${f.pinned ? ' on' : ''}`}
                        aria-label={f.pinned ? 'Retirer des documents importants' : 'Ajouter aux documents importants'}
                        title={f.pinned ? 'Retirer des documents importants' : 'Ajouter aux documents importants'}
                        onClick={(ev) => {
                          ev.preventDefault()
                          ev.stopPropagation()
                          togglePin(e, f.id)
                        }}
                      >
                        <Icon name="star" size={16} />
                      </span>
                    </span>
                    <span className="doc-info">
                      <span className="doc-title">{f.name}</span>
                      <span className="doc-meta">{f.kind === 'file' ? `Chiffré · ${fmtSize(f.size)}` : `Ouvrir dans ${icloud ? 'iCloud' : 'Drive'}`}</span>
                    </span>
                  </>
                )
                return f.kind === 'drive' ? (
                  <a key={f.id} className="tile doc-card" href={f.url} target="_blank" rel="noopener noreferrer" style={{ '--cat': c.color } as React.CSSProperties}>
                    {inner}
                  </a>
                ) : (
                  <button key={f.id} className="tile doc-card" onClick={() => setOpen(f)} style={{ '--cat': c.color } as React.CSSProperties}>
                    {inner}
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {e.tags.length > 0 && (
          <div className="tags">
            {e.tags.map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </div>
        )}

        <p className="muted small">
          Créée le {fmtDate(e.created_at)} · modifiée le {fmtDate(e.updated_at)}
        </p>
      </article>
      {open && <FileViewer file={open} onClose={() => setOpen(null)} />}
    </>
  )
}
