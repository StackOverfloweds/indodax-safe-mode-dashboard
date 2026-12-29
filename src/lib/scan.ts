import type { Coin, Scan } from './source'
import { coin, percent } from './format'

/** Sinyal beli yang layak dulu, lalu yang layak dan paling dekat ke batas beli, lalu sisanya. */
export function sortCoins(coins: Coin[]): Coin[] {
  const rank = (c: Coin) => (c.eligible ? (c.action === 'buy' ? 0 : 1) : c.action === 'buy' ? 2 : c.stop_pct > 0 ? 3 : 4)
  return [...coins].sort((a, b) => rank(a) - rank(b) || a.gap - b.gap)
}

export const pick = (coins: Coin[], all: boolean, query: string): Coin[] => {
  const q = query.trim().toLowerCase()
  return sortCoins(coins.filter((c) => (q ? c.pair.replace(/_idr$/, '').includes(q) : all || c.eligible)))
}

export function headline(s: Scan): string {
  const ok = s.coins.filter((c) => c.eligible)
  const buy = ok.filter((c) => c.action === 'buy')
  if (s.scanned === 0) return 'Pemindaian baru dimulai.'
  if (buy.length > 3) return `${buy.length} koin layak sedang memberi sinyal beli.`
  if (buy.length) return `Sinyal beli di ${new Intl.ListFormat('id-ID').format(buy.map((c) => coin(c.pair)))}.`
  const near = sortCoins(ok)[0]
  if (!near) return 'Belum ada koin yang layak dibeli.'
  return near.gap > 0 ? `Belum ada sinyal beli. ${coin(near.pair)} paling dekat, perlu naik ${percent(near.gap)}.` : `Belum ada sinyal beli. ${coin(near.pair)} di atas batas beli, menunggu candle tutup.`
}
