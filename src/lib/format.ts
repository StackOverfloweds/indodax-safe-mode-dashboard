const nf = (min: number, max = min) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: min, maximumFractionDigits: max })
const n0 = nf(0)
const n1 = nf(1)
const n2 = nf(2)
const short = nf(0, 2)
const coinQty = nf(0, 8)
const small = new Intl.NumberFormat('id-ID', { maximumSignificantDigits: 4 })

export const coin = (pair: string) => pair.replace(/_idr$/, '').toUpperCase()
export const rupiah = (v: number) => (Math.abs(v) > 0 && Math.abs(v) < 100 ? `Rp${small.format(v)}` : `${v < 0 ? '-' : ''}Rp${n0.format(Math.abs(v))}`)

/** Rp1,23 jt; dipakai di tempat sempit. */
export function rupiahShort(v: number): string {
  const a = Math.abs(v)
  const sign = v < 0 ? '-' : ''
  if (a >= 1e9) return `${sign}Rp${short.format(a / 1e9)} M`
  if (a >= 1e6) return `${sign}Rp${short.format(a / 1e6)} jt`
  return rupiah(v)
}

const signed = (v: number, text: string) => (v > 0 ? `+${text}` : v < 0 ? `-${text}` : text)
export const percent = (v: number, digits: 1 | 2 = 1) => `${(digits === 2 ? n2 : n1).format(v)}%`
export const signedPercent = (v: number, digits: 1 | 2 = 1) => {
  const r = Number(v.toFixed(digits))
  return signed(r, `${(digits === 2 ? n2 : n1).format(Math.abs(r))}%`)
}
export const signedRupiah = (v: number) => signed(Math.round(v), rupiah(Math.abs(Math.round(v))))
export const qty = (v: number) => coinQty.format(v)

const df = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', o)
const clockF = df({ hour: '2-digit', minute: '2-digit', second: '2-digit' })
const dayF = df({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const dateF = df({ day: 'numeric', month: 'short', year: 'numeric' })
export const clock = (ms: number) => clockF.format(ms)
export const dateTime = (ms: number) => dayF.format(ms)
export const date = (ms: number) => dateF.format(ms)

export function duration(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60_000))
  if (m < 1) return 'kurang dari semenit'
  if (m < 60) return `${m} menit`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h} jam ${m % 60} menit`
  return `${Math.floor(h / 24)} hari`
}
