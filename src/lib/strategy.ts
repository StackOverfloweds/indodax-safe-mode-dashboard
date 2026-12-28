import type { Candle, PairStatus } from './source'

// Angka yang sama dengan internal/strategy di repo bot.
export const BREAKOUT = 180
export const EXIT = 60
export const TREND = 1200

export type State = 'baca' | 'tunggu' | 'beli' | 'tahan' | 'jual'

export const STATE_LABEL: Record<State, string> = {
  baca: 'Membaca',
  tunggu: 'Tunggu',
  beli: 'Beli',
  tahan: 'Tahan',
  jual: 'Jual',
}

export function stateOf(p: PairStatus): State {
  if (p.exiting) return 'jual'
  if (p.position) return p.signal.ready && p.signal.action === 'sell' ? 'jual' : 'tahan'
  if (p.entries.length > 0) return 'beli'
  if (!p.signal.ready || p.last <= 0) return 'baca'
  return p.signal.action === 'buy' ? 'beli' : 'tunggu'
}

/** Harga penutupan yang memicu pembelian: harus melewati dua batas sekaligus. */
export const buyLevel = (p: PairStatus) => Math.max(p.signal.breakout, p.signal.trend)

/** Harga yang memicu penjualan posisi: mana yang lebih dulu tersentuh saat turun. */
export const sellLevel = (p: PairStatus) => Math.max(p.signal.exit_level, p.position?.stop_loss ?? 0)

/** Jarak dari harga sekarang ke level, dalam persen harga sekarang. */
export const gap = (p: PairStatus, level: number) => (level / p.last - 1) * 100

export interface Rail {
  price: number
  buy: number
  sell: number
  trend: number
  stop: number | null
  entry: number | null
}

/** Posisi setiap penanda pada lintasan, 0 (paling kiri) sampai 1. */
export function rail(p: PairStatus): Rail | null {
  const s = p.signal
  if (!s.ready || p.last <= 0) return null
  const stop = p.position?.stop_loss ?? null
  const low = Math.min(s.exit_level, stop ?? Infinity)
  const high = buyLevel(p)
  if (!(high > low)) return null
  // Garis jual dan beli berada di 12% dan 88% agar harga yang melewatinya tetap terlihat.
  const at = (v: number) => Math.min(1, Math.max(0, 0.12 + ((v - low) / (high - low)) * 0.76))
  return {
    price: at(p.last),
    buy: at(high),
    sell: at(s.exit_level),
    trend: at(s.trend),
    stop: stop === null ? null : at(stop),
    entry: p.position ? at(p.position.entry) : null,
  }
}

export interface Condition {
  met: boolean
  label: string
  level: number
  /** Persen dari harga sekarang ke level. */
  distance: number
}

export function conditions(p: PairStatus): Condition[] {
  const { signal: s, last } = p
  if (!s.ready || last <= 0) return []
  const c = (met: boolean, label: string, level: number) => ({ met, label, level, distance: gap(p, level) })
  if (p.position) {
    const out = [
      c(last > p.position.stop_loss, 'Di atas stop loss', p.position.stop_loss),
      c(last >= s.exit_level, 'Di atas harga terendah 10 hari', s.exit_level),
    ]
    if (p.position.take_profit > 0) out.push(c(last < p.position.take_profit, 'Belum mencapai take profit', p.position.take_profit))
    return out
  }
  return [
    c(last > s.breakout, 'Menembus harga tertinggi 30 hari', s.breakout),
    c(last > s.trend, 'Di atas rata-rata 200 hari', s.trend),
  ]
}

/** Waktu candle berikutnya selesai dinilai, dalam milidetik; null bila belum ada sinyal. */
export function nextDecision(pairs: PairStatus[], timeframe: number): number | null {
  const times = pairs.filter((p) => p.signal.ready).map((p) => Date.parse(p.signal.candle_time))
  return times.length ? Math.max(...times) + 2 * timeframe * 60_000 : null
}

export interface Levels {
  breakout: (number | null)[]
  exit: (number | null)[]
  trend: (number | null)[]
}

/** Garis keputusan yang berlaku pada setiap candle, dihitung dari candle sebelumnya. */
export function levels(cs: Candle[]): Levels {
  const out: Levels = { breakout: [], exit: [], trend: [] }
  let sum = 0
  cs.forEach((c, i) => {
    sum += c.close - (i >= TREND ? cs[i - TREND]!.close : 0)
    let hi = -Infinity
    let lo = Infinity
    for (let j = Math.max(0, i - BREAKOUT); j < i; j++) {
      hi = Math.max(hi, cs[j]!.high)
      if (j >= i - EXIT) lo = Math.min(lo, cs[j]!.low)
    }
    out.breakout.push(i >= BREAKOUT ? hi : null)
    out.exit.push(i >= EXIT ? lo : null)
    out.trend.push(i >= TREND - 1 ? sum / TREND : null)
  })
  return out
}
