import { useEffect, useState } from 'react'

/** Routage par hash (#/c/sante, #/e/<id>…) : fonctionne sur GitHub Pages sans configuration. */
export function useHashRoute() {
  const read = () => location.hash.replace(/^#/, '').split('/').filter(Boolean)
  const [parts, setParts] = useState<string[]>(read)
  useEffect(() => {
    const on = () => {
      setParts(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return parts
}

export const go = (hash: string) => {
  location.hash = hash
}
