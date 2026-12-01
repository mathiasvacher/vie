import Icon from './icon'

export default function EmptyState({ text, cat }: { text: string; cat?: string }) {
  return (
    <div className="empty">
      <p>{text}</p>
      <a className="btn btn-primary" href={`#/nouveau${cat ? '/' + cat : ''}`}>
        <Icon name="plus" />
        <span>Ajouter un document</span>
      </a>
    </div>
  )
}
