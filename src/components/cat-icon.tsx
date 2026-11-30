import { CAT } from '../data/categories'
import type { CategoryId } from '../types'
import Icon from './icon'

export default function CatIcon({ id, large }: { id: CategoryId; large?: boolean }) {
  const c = CAT[id] ?? CAT.autres
  return (
    <span className={`cat-icon${large ? ' cat-icon-lg' : ''}`} style={{ '--cat': c.color } as React.CSSProperties}>
      <Icon name={c.id} size={large ? 24 : 20} />
    </span>
  )
}
