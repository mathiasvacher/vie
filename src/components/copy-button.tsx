import { copy } from '../utils/copy'
import Icon from './icon'

export default function CopyButton({ value, label }: { value: string; label?: string }) {
  return (
    <button
      type="button"
      className="btn btn-ghost icon-btn copy-btn"
      aria-label={`Copier ${label ?? value}`}
      title="Copier"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        copy(value, label ? `${label} copié` : 'Copié')
      }}
    >
      <Icon name="copy" size={16} />
    </button>
  )
}
