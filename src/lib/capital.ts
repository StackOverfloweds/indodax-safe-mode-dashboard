import type { AccountAsset, PairStatus, Status } from './source'

export interface Holding {
  pair: string
  /** Modal yang sudah menjadi koin, sebesar harga belinya. */
  cost: number
  value: number
  /** Masih tertahan di order beli. */
  pending: number
  pnl: number
  pnlPct: number
}

export function holding(p: PairStatus): Holding {
  const pos = p.position
  const value = pos ? pos.qty * (p.bid || pos.entry) : 0
  return {
    pair: p.pair,
    cost: pos?.cost ?? 0,
    value,
    pending: p.entries.reduce((t, e) => t + (e.qty - e.filled_qty) * e.price, 0),
    pnl: pos?.pnl ?? 0,
    pnlPct: pos?.pnl_pct ?? 0,
  }
}

export interface Part {
  id: string
  kind: 'coin' | 'pending' | 'cash'
  value: number
  /** Bagian dari total, 0 sampai 1. */
  share: number
}

/** Pembagian seluruh modal bot: koin terbesar dulu, lalu order, lalu tunai. */
export function split(status: Status): Part[] {
  const coins = status.pairs.map(holding).filter((h) => h.value > 0).sort((a, b) => b.value - a.value)
  const parts = [
    ...coins.map((h) => ({ id: h.pair, kind: 'coin' as const, value: h.value })),
    { id: 'pending', kind: 'pending' as const, value: status.idr_held },
    { id: 'cash', kind: 'cash' as const, value: status.idr_free },
  ].filter((p) => p.value > 0)
  const total = parts.reduce((t, p) => t + p.value, 0)
  return parts.map((p) => ({ ...p, share: p.value / total }))
}

/** Koin di akun yang bukan dibeli bot. */
export const outside = (status: Status) =>
  (status.wallet ?? [])
    .map((a) => ({ ...a, qty: a.free + a.held - a.bot }))
    .filter((a) => a.asset !== 'idr' && a.qty > 1e-8 && (a.price === 0 || a.qty * a.price >= 1))

const SMALL = 1000

/** Ringkasan saldo akun; koin di bawah Rp1.000 dan tanpa harga dipisahkan. */
export function summarize(assets: AccountAsset[]) {
  const all = assets.map((a) => ({ ...a, value: (a.free + a.held) * a.price }))
  const idr = all.find((a) => a.asset === 'idr')
  const coins = all.filter((a) => a.asset !== 'idr')
  return {
    total: all.reduce((t, a) => t + a.value, 0),
    idr: idr?.free ?? 0,
    held: idr?.held ?? 0,
    coins: coins.filter((a) => a.value >= SMALL),
    small: coins.filter((a) => a.price > 0 && a.value < SMALL),
    unknown: coins.filter((a) => a.price <= 0),
  }
}
