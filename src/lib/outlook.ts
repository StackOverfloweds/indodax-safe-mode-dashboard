import { coin, percent } from './format'
import type { Chance, OutlookBoard, OutlookCoin, Record as Report } from './source'

export const RANKED = '1 hari'

export const chance = (c: OutlookCoin, horizon: string): Chance | undefined => c.outlook.find((o) => o.horizon === horizon)

/** Koin yang punya perkiraan untuk jangka waktu itu, dari selisih untung dan rugi terbesar. */
export function rank(coins: OutlookCoin[], horizon: string): { coin: OutlookCoin; chance: Chance }[] {
  return coins
    .flatMap((c) => {
      const o = chance(c, horizon)
      return o ? [{ coin: c, chance: o }] : []
    })
    .sort((a, b) => b.chance.gain - b.chance.loss - (a.chance.gain - a.chance.loss))
}

export function headline(b: OutlookBoard, horizon: string): string {
  const top = rank(b.coins, horizon)[0]
  if (!top) return b.error ? 'Peringkat belum tersedia.' : 'Peringkat sedang disusun.'
  const { gain, loss } = top.chance
  const name = coin(top.coin.pair)
  const odds = `peluang untung ${percent(gain * 100)}, peluang rugi ${percent(loss * 100)}`
  return gain > loss ? `Dalam ${horizon}, ${name} paling berpeluang: ${odds}.` : `Dalam ${horizon}, semua koin lebih berpeluang rugi. ${name} yang terbaik: ${odds}.`
}

/** Seberapa jauh angka jangka waktu ini boleh dipercaya. */
export function reliability(r: Report): string {
  if (r.samples < 500) return 'Belum cukup catatan'
  if (!r.proven) return 'Tidak lebih baik dari menebak'
  return r.direction >= 0.55 ? 'Bisa menebak besar gerakan dan arahnya' : r.direction >= 0.52 ? 'Bisa menebak besar gerakan, arahnya hanya sedikit' : 'Bisa menebak besar gerakan, bukan arahnya'
}
