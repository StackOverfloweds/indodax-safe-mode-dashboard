// Browser bisa menolak penyimpanan (mode privat); dashboard tetap harus berjalan.
export type Theme = 'dark' | 'blue' | 'light'
export type Mode = 'setup' | 'monitoring'
export interface Connection {
  url: string
  token: string
  remember: boolean
}

const KEY = 'safe-mode:'

function read(store: () => Storage, key: string): string | null {
  try {
    return store().getItem(KEY + key)
  } catch {
    return null
  }
}

function write(store: () => Storage, key: string, value: string | null) {
  try {
    if (value === null) store().removeItem(KEY + key)
    else store().setItem(KEY + key, value)
  } catch {
    /* tidak tersimpan */
  }
}

const local = () => localStorage
const session = () => sessionStorage

export const loadTheme = (): Theme => {
  const t = read(local, 'theme')
  return t === 'blue' || t === 'light' ? t : 'dark'
}
export const saveTheme = (t: Theme) => write(local, 'theme', t)

export const loadMode = (): Mode => (read(local, 'mode') === 'monitoring' ? 'monitoring' : 'setup')
export const saveMode = (m: Mode) => write(local, 'mode', m)

/** Token hanya bertahan sampai tab ditutup, kecuali pengguna meminta diingat. */
export function loadConnection(): Connection | null {
  for (const [store, remember] of [[session, false], [local, true]] as const) {
    try {
      const c = JSON.parse(read(store, 'connection') ?? 'null') as Partial<Connection> | null
      if (c && typeof c.url === 'string' && typeof c.token === 'string' && c.token) return { url: c.url, token: c.token, remember }
    } catch {
      /* isi rusak dianggap belum pernah tersambung */
    }
  }
  return null
}

export function saveConnection(c: Connection | null) {
  write(session, 'connection', null)
  write(local, 'connection', null)
  if (c) write(c.remember ? local : session, 'connection', JSON.stringify({ url: c.url, token: c.token }))
}
