import { httpSource, type Source } from './source'

const env = import.meta.env

/** Diisi saat build bila dashboard dipasang di dalam aplikasi lain; lihat README. */
export const EMBEDDED = Boolean(env.VITE_EMBED_API)

/** Memakai alamat dan sesi login aplikasi itu. Token dibaca setiap kali karena bisa diperbarui. */
export function embeddedSource(): Source {
  const key = env.VITE_EMBED_TOKEN_KEY || 'token'
  return httpSource(new URL(env.VITE_EMBED_API!, location.href).href.replace(/\/+$/, ''), () => {
    try {
      return localStorage.getItem(key) ?? ''
    } catch {
      return ''
    }
  })
}
