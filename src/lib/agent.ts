import { percent, signedPercent } from './format'
import type { Agent, Decision, PairStatus } from './source'
import type { State } from './strategy'

export const MEMBERS = 10

export const byAgent = (p: PairStatus) => p.decider === 'agent' && p.decision != null

/** Pendapat agen untuk koin yang sudah atau belum dipegang. */
export const opinion = (d: Decision, held: boolean): State => (held ? (d.stay ? 'tahan' : 'jual') : d.enter ? 'beli' : 'tunggu')

export function reason(d: Decision, held: boolean): string {
  const edge = signedPercent(d.edge, 2)
  if (held) return d.stay ? `Perkiraan keuntungan memegang ${edge}, dijual bila di bawah ${signedPercent(d.sell_below, 2)}` : `Perkiraan keuntungan memegang ${edge}, sudah di bawah batas jual`
  return d.enter ? `Perkiraan keuntungan memegang ${edge}, melebihi biaya beli` : `Perkiraan keuntungan memegang ${edge}, butuh di atas ${signedPercent(d.buy_above, 2)}`
}

export const votes = (d: Decision, held: boolean) => `${Math.round((held ? d.votes_stay : d.votes) * MEMBERS)} dari ${MEMBERS}`

export const why = (d: Decision) => d.factors.map((f) => `${f.name} ${f.effect >= 0 ? 'mendukung' : 'menahan'}`).join(', ')

export function headline(a: Agent): string {
  if (a.lessons === 0 && a.curve.length === 0) return a.error ? 'Agen belum berjalan.' : 'Agen sedang membaca riwayat.'
  if (a.deciding) return 'Agen memutuskan sendiri kapan membeli dan menjual koin utama.'
  if (a.mode === 'watch') return 'Agen hanya memberi pendapat. Bot memakai strategi tren.'
  if (a.consent) return 'Agen belum lulus syarat untuk memutuskan sendiri. Sinyal datang dari strategi tren, tetapi bot hanya membeli bila agen setuju.'
  return 'Agen belum lulus syarat, jadi bot memakai strategi tren.'
}

/** Kesimpulan jujur dua tahun terakhir; null bila catatannya belum cukup. */
export function verdict(a: Agent): string | null {
  const r = a.recent
  if (!r) return null
  const more = r.agent.return > r.trend.return
  const deeper = r.agent.drawdown > r.trend.drawdown * 1.2
  const first = `Dua tahun terakhir agen menghasilkan ${signedPercent(r.agent.return)} dan strategi tren ${signedPercent(r.trend.return)}.`
  const risk = deeper ? ` ${more ? 'Tetapi penurunan' : 'Penurunan'} terdalamnya ${percent(r.agent.drawdown)}, lebih besar dari ${percent(r.trend.drawdown)}.` : ''
  return first + risk
}
