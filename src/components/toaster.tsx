import { useEffect, useState } from 'react'
import type { ToastKind } from '../utils/toast'

interface T {
  id: number
  message: string
  kind: ToastKind
}

export default function Toaster() {
  const [items, setItems] = useState<T[]>([])
  useEffect(() => {
    const on = (e: Event) => {
      const { message, kind } = (e as CustomEvent<{ message: string; kind: ToastKind }>).detail
      const id = Date.now() + Math.random()
      setItems((xs) => [...xs, { id, message, kind }])
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3200)
    }
    window.addEventListener('vie-toast', on)
    return () => window.removeEventListener('vie-toast', on)
  }, [])
  return (
    <div className="toaster" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}
