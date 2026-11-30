export type ToastKind = 'info' | 'error'

/** Affiche un message éphémère (écouté par <Toaster />). */
export const toast = (message: string, kind: ToastKind = 'info') =>
  window.dispatchEvent(new CustomEvent('vie-toast', { detail: { message, kind } }))
