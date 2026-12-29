import { coin, rupiah } from './format'
import type { Recommendation, Suggestion } from './source'
import type { State } from './strategy'

export const STATE_OF: Record<Suggestion['action'], State> = { buy: 'beli', sell: 'jual', hold: 'tahan', wait: 'tunggu' }

const ORDER: Suggestion['action'][] = ['buy', 'sell', 'hold', 'wait']

/** Yang perlu tindakan lebih dulu; urutan dari bot dipertahankan di dalam tiap kelompok. */
export const sortSuggestions = (items: Suggestion[]) => [...items].sort((a, b) => ORDER.indexOf(a.action) - ORDER.indexOf(b.action))

const list = (xs: string[]) => new Intl.ListFormat('id-ID').format(xs)

export function headline(r: Recommendation): string {
  const by = (a: Suggestion['action']) => r.items.filter((s) => s.action === a)
  const parts: string[] = []
  if (by('buy').length) parts.push(`Beli ${list(by('buy').map((s) => `${coin(s.pair)} sekitar ${rupiah(s.amount)}`))}.`)
  if (by('sell').length) parts.push(`Strategi menyarankan keluar dari ${list(by('sell').map((s) => coin(s.pair)))}.`)
  if (!by('buy').length) parts.push('Jangan membeli dulu: belum ada koin yang memenuhi syarat.')
  return parts.join(' ')
}

const about = (v: number) => rupiah(Math.ceil(v / 10_000) * 10_000)

/** Penjelasan bila modal tidak cukup untuk semua koin; null bila cukup. */
export function sizeWarning(r: Recommendation): string | null {
  const n = r.items.length
  if (r.min_capital <= 0 || r.fits >= n) return null
  const full = `Untuk ${n} koin dibutuhkan sekitar ${about(r.min_capital)}.`
  if (r.fits === 0) return `Rupiah di akun belum cukup untuk membeli koin apa pun. ${full}`
  return `Modal ini cukup untuk sekitar ${r.fits} koin. ${full} Tambah modal, atau kurangi daftar TRADING_PAIRS di .env bot.`
}
