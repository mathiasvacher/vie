// Valeurs lues depuis .env.local au moment du build (voir .env.example).
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? ''
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY ?? ''

// Verrouillage automatique après inactivité (minutes)
export const AUTO_LOCK_MINUTES = 10
