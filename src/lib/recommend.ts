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

/** Penjelasan bila modal membatasi jumlah koin; null bila tidak perlu. */
export function sizeWarning(r: Recommendation): string | null {
  if (r.min_capital <= 0) return null
  if (r.fits === 0) return `Rupiah di akun belum cukup. Bot mulai bisa membeli dari ${rupiah(r.min_capital)}.`
  if (r.fits === 1) return `Modal ini hanya cukup untuk satu koin, jadi hampir semuanya masuk ke satu pembelian. Bila rugi dan sisanya di bawah ${rupiah(r.min_capital)}, bot berhenti membeli.`
  return null
}
