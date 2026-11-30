import type { Theme } from '../hooks/use-theme'
import Icon from './icon'

export default function ThemeSwitcher({ theme, toggle, className = 'nav-item' }: { theme: Theme; toggle: () => void; className?: string }) {
  return (
    <button className={className} onClick={toggle}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      <span>{theme === 'dark' ? 'Thème clair' : 'Thème sombre'}</span>
    </button>
  )
}
