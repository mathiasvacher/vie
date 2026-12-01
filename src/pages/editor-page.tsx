import { useState, type FormEvent } from 'react'
import Icon from '../components/icon'
import { useVault } from '../context/vault-context'
import { CATEGORIES, isCategory } from '../data/categories'
import { go } from '../hooks/use-hash-route'
import type { Attachment, CategoryId, Field } from '../types'
import { fmtSize, isDriveUrl, linkSource } from '../utils/format'
import { toast } from '../utils/toast'

export default function EditorPage({ id, presetCat }: { id?: string; presetCat?: string }) {
  const { entries, saveEntry } = useVault()
  const existing = id ? entries.find((x) => x.id === id) ?? null : null

  const [title, setTitle] = useState(existing?.title ?? '')
  const [category, setCategory] = useState<CategoryId>(existing?.category ?? (isCategory(presetCat) ? presetCat : 'sante'))
  const [subcategory, setSubcategory] = useState(existing?.subcategory ?? '')
  const subSuggestions = [...new Set(entries.filter((x) => x.category === category && x.subcategory).map((x) => x.subcategory as string))].sort()
  const [date, setDate] = useState(existing?.date ?? '')
  const [expires, setExpires] = useState(existing?.expires ?? '')
  const [fields, setFields] = useState<Field[]>(existing?.fields ?? [])
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '))
  const [kept, setKept] = useState<Attachment[]>(existing?.files ?? [])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [driveName, setDriveName] = useState('')
  const [driveUrl, setDriveUrl] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState('')

  if (id && !existing) return <p className="muted">Fiche introuvable.</p>

  const setField = (i: number, patch: Partial<Field>) => setFields((fs) => fs.map((f, j) => (j === i ? { ...f, ...patch } : f)))

  const addDrive = () => {
    const url = driveUrl.trim()
    if (!isDriveUrl(url)) return setErr('Colle un lien Google Drive (drive.google.com…) ou iCloud (www.icloud.com/iclouddrive/…).')
    setErr('')
    setKept((k) => [...k, { kind: 'drive', id: crypto.randomUUID(), url, name: driveName.trim() || `Document ${linkSource(url)}` }])
    setDriveName('')
    setDriveUrl('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    setBusy('Enregistrement…')
    try {
      const saved = await saveEntry({
        existing,
        payload: {
          category,
          subcategory: subcategory.trim() || undefined,
          title: title.trim(),
          date,
          expires,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
          fields: fields.map((f) => ({ label: f.label.trim(), value: f.value.trim() })).filter((f) => f.label || f.value),
          notes: notes.trim(),
        },
        kept,
        newFiles,
        onProgress: setBusy,
      })
      toast('Fiche enregistrée')
      go('/e/' + saved.id)
    } catch (e2) {
      console.error(e2)
      setErr("Échec de l'enregistrement : " + ((e2 as Error).message || String(e2)))
      setBusy(null)
    }
  }

  const back = existing ? `#/e/${existing.id}` : isCategory(presetCat) ? `#/c/${presetCat}` : '#/'

  return (
    <>
      <a className="back" href={back}>
        <Icon name="back" />
        <span>Annuler</span>
      </a>
      <h1 className="page-title">{existing ? 'Modifier la fiche' : 'Nouvelle fiche'}</h1>
      <form className="tile pad editor stack" onSubmit={submit}>
        <div className="row">
          <label className="grow">
            Titre
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Carte vitale, Bail appartement, Bilan sanguin…" />
          </label>
          <label>
            Rubrique
            <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <span>
            Sous-catégorie <span className="muted small">(facultatif, ex. Fluid Topics, Mutuelle, Appartement Bron)</span>
          </span>
          <input list="subcats" value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="Aucune" />
          <datalist id="subcats">
            {subSuggestions.map((sc) => (
              <option key={sc} value={sc} />
            ))}
          </datalist>
        </label>
        <div className="row">
          <label>
            Date du document
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>
            <span>
              Échéance <span className="muted small">(facultatif)</span>
            </span>
            <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </label>
        </div>

        <fieldset>
          <legend>Informations</legend>
          <p className="muted small">Numéros, contacts, montants… Ex. « N° de sécu », « IBAN », « Médecin traitant ».</p>
          {fields.map((f, i) => (
            <div key={i} className="field-row">
              <input className="f-label" placeholder="Intitulé" value={f.label} onChange={(e) => setField(i, { label: e.target.value })} />
              <input className="f-value" placeholder="Valeur" value={f.value} onChange={(e) => setField(i, { value: e.target.value })} />
              <button type="button" className="btn btn-ghost icon-btn" aria-label="Retirer" onClick={() => setFields((fs) => fs.filter((_, j) => j !== i))}>
                <Icon name="x" />
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost align-start" onClick={() => setFields((fs) => [...fs, { label: '', value: '' }])}>
            <Icon name="plus" />
            <span>Ajouter une information</span>
          </button>
        </fieldset>

        <label>
          Notes
          <textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tout ce qui est utile à retenir…" />
        </label>

        <fieldset>
          <legend>Documents</legend>
          {kept.map((f) => (
            <div key={f.id} className="file-chip">
              <Icon name={f.kind === 'drive' ? 'drive' : 'file'} />
              <span className="ellipsis">{f.name}</span>
              <span className="muted small">{f.kind === 'drive' ? linkSource(f.url) : fmtSize(f.size)}</span>
              <button type="button" className="btn btn-ghost icon-btn" aria-label="Retirer" onClick={() => setKept((k) => k.filter((x) => x.id !== f.id))}>
                <Icon name="x" />
              </button>
            </div>
          ))}
          {newFiles.map((f, i) => (
            <div key={i} className="file-chip">
              <Icon name="file" />
              <span className="ellipsis">{f.name}</span>
              <span className="muted small">{fmtSize(f.size)} · nouveau</span>
              <button type="button" className="btn btn-ghost icon-btn" aria-label="Retirer" onClick={() => setNewFiles((n) => n.filter((_, j) => j !== i))}>
                <Icon name="x" />
              </button>
            </div>
          ))}

          <div className="drive-add">
            <p className="small">
              <strong>Lier un fichier Google Drive ou iCloud</strong>
              <span className="muted">
                {' '}
                · Drive : clic droit → Partager → Copier le lien (accès « Restreint ») · iCloud : clic droit → Partager → Collaborer → « Seules les
                personnes invitées » → Copier le lien
              </span>
            </p>
            <div className="drive-row">
              <input placeholder="Nom (ex. Bail 2024)" value={driveName} onChange={(e) => setDriveName(e.target.value)} />
              <input type="url" placeholder="https://drive.google.com/… ou https://www.icloud.com/…" value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} />
              <button type="button" className="btn" onClick={addDrive} disabled={!driveUrl.trim()}>
                <Icon name="drive" />
                <span>Lier</span>
              </button>
            </div>
          </div>

          <label className="btn btn-ghost file-pick">
            <Icon name="paperclip" />
            <span>Ou envoyer un fichier chiffré dans l'appli</span>
            <input
              type="file"
              multiple
              hidden
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                setNewFiles((n) => [...n, ...files])
                e.target.value = ''
              }}
            />
          </label>
        </fieldset>

        <label>
          <span>
            Mots-clés <span className="muted small">(séparés par des virgules)</span>
          </span>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ex. 2026, mutuelle, remboursement" />
        </label>

        {err && <p className="error">{err}</p>}
        <div className="row end">
          <button type="submit" className="btn btn-primary" disabled={!!busy}>
            {busy ?? 'Enregistrer'}
          </button>
        </div>
        <p className="muted small lock-note">
          <Icon name="lock" size={14} /> Les infos de la fiche sont chiffrées sur cet appareil avant l'envoi.
        </p>
      </form>
    </>
  )
}
