import { coin, rupiah } from './format'
import { chance, RANKED } from './outlook'
import type { Chance, OutlookBoard, Recommendation, Suggestion } from './source'

export const MAX = 1_000_000_000_000
export const PRESETS = [50_000, 100_000, 250_000, 500_000, 1_000_000]

/** Membaca "Rp200.000" menjadi 200000; 0 bila kosong. */
export const parseAmount = (text: string): number => Math.min(MAX, Number(text.replace(/\D/g, '').slice(0, 13)))
export const showAmount = (n: number) => (n > 0 ? n.toLocaleString('id-ID') : '')

export interface Row {
  item: Suggestion
  chance: Chance | undefined
}

/** Yang disarankan beli dulu, lalu yang peluangnya terbaik. */
export function rows(r: Recommendation, b: OutlookBoard | null): Row[] {
  const score = (x: Row) => (x.chance ? x.chance.gain - x.chance.loss : -2)
  return r.items
    .map((item) => {
      const c = b?.coins.find((x) => x.pair === item.pair)
      return { item, chance: c && chance(c, RANKED) }
    })
    .sort((x, y) => Number(y.item.action === 'buy') - Number(x.item.action === 'buy') || score(y) - score(x))
}

export function planHeadline(r: Recommendation, list: Row[]): string {
  if (r.fits === 0) return `Belum cukup. Pembelian terkecil ${rupiah(r.min_capital)}.`
  const buy = list.filter((x) => x.item.action === 'buy')
  if (buy.length) return `Beli ${new Intl.ListFormat('id-ID').format(buy.map((x) => `${coin(x.item.pair)} ${rupiah(x.item.amount)}`))}.`
  if (list.length === 0) return 'Bot masih membaca data pasar.'
  return 'Tunggu dulu. Belum ada koin yang memenuhi syarat beli.'
}

/** Ringkasan rupiah: yang dipakai, sisanya, dan rugi bila semua stop loss kena. */
export function totals(r: Recommendation) {
  const buy = r.items.filter((s) => s.action === 'buy')
  const spend = buy.reduce((t, s) => t + s.amount, 0)
  return { spend, rest: r.capital - spend, loss: buy.reduce((t, s) => t + s.loss, 0) }
}
