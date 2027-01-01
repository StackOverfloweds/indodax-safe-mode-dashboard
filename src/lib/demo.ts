import { percent, rupiah, signedPercent } from './format'
import type { Coin, BotEvent, Candle, EquityPoint, PairStatus, Source, Status, Step, Tick, Trade, Decision, ModeInfo, Recommendation } from './source'
import { buyLevel, gap, levels, sellLevel, TREND } from './strategy'

// Data contoh: harga acak yang dijalankan lewat aturan strategi yang sama, sehingga
// setiap angka di layar saling cocok. Tidak ada hubungannya dengan harga sungguhan.

const TF = 4 * 3600
const N = TREND * 2
const COINS: [pair: string, price: number, vol: number, drift: number][] = [
  ['btc_idr', 1.62e9, 0.009, 0.00045],
  ['eth_idr', 6.1e7, 0.012, -0.0001],
  ['xrp_idr', 3.9e4, 0.015, 0.0005],
  ['doge_idr', 3.4e3, 0.018, -0.0004],
  ['bnb_idr', 1.45e7, 0.009, 0.0003],
  ['ada_idr', 1.1e4, 0.015, -0.0005],
  ['ltc_idr', 1.7e6, 0.012, 0],
  ['sol_idr', 3.2e6, 0.015, 0.0006],
  ['trx_idr', 5.4e3, 0.007, 0.0002],
  ['link_idr', 3.6e5, 0.014, -0.0002],
]

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const iso = (s: number) => new Date(s * 1000).toISOString()

interface Sim {
  candles: Candle[]
  trades: Trade[]
  equity: number[]
  status: PairStatus
}

function simulate(index: number, end: number): Sim {
  const [pair, target, vol, drift] = COINS[index]!
  const r = rng(index * 7919 + 11)
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
  const candles: Candle[] = []
  let price = 1
  let mood = 0
  for (let i = 0; i < N; i++) {
    mood = mood * 0.985 + gauss() * vol * 0.03
    const open = price
    price *= Math.exp(drift + mood + gauss() * vol)
    const wick = () => 1 + Math.abs(gauss()) * vol * 0.4
    candles.push({ time: end - (N - 1 - i) * TF, open, high: Math.max(open, price) * wick(), low: Math.min(open, price) / wick(), close: price, volume: 1 + r() * 9 })
  }
  const k = target / price
  for (const c of candles) (['open', 'high', 'low', 'close'] as const).forEach((f) => (c[f] *= k))

  const lv = levels(candles)
  const trades: Trade[] = []
  const equity: number[] = []
  let cash = 1e6
  let pos: { qty: number; entry: number; stop: number; at: number } | null = null
  let atr = 0
  candles.forEach((c, i) => {
    atr = i ? atr + (c.high - c.low - atr) / 60 : c.high - c.low
    const [b, x, t] = [lv.breakout[i], lv.exit[i], lv.trend[i]]
    if (b != null && x != null && t != null) {
      if (pos && (c.low <= pos.stop || c.close < x)) {
        const exit = c.low <= pos.stop ? pos.stop : c.close
        const pnl = pos.qty * (exit * 0.9959 - pos.entry * 1.002)
        trades.push({
          id: `${pair}-${i}`, pair, opened_at: iso(pos.at), closed_at: iso(c.time + TF), entry: pos.entry, exit, qty: pos.qty, pnl,
          pnl_pct: (pnl / (pos.qty * pos.entry)) * 100, reason: exit === pos.stop ? 'stop_loss' : 'trend_exit', estimated: false,
        })
        cash += pnl
        pos = null
      } else if (!pos && c.close > b && c.close > t) {
        const stop = c.close - 5 * atr
        pos = { qty: Math.min(cash, (cash * 0.04 * c.close) / (c.close - stop)) / c.close, entry: c.close, stop, at: c.time + TF }
      }
    }
    equity.push(cash + (pos ? pos.qty * (c.close - pos.entry) : 0))
  })
  const last = candles[N - 1]!
  const open = pos as { qty: number; entry: number; stop: number; at: number } | null
  const volChange = 0.75 + r() * 0.6
  return {
    candles: candles.slice(-(TREND + 60)), trades, equity,
    status: {
      pair, last: last.close, bid: last.close, ask: last.close * 1.0004,
      high_24h: Math.max(...candles.slice(-6).map((c) => c.high)), low_24h: Math.min(...candles.slice(-6).map((c) => c.low)),
      signal: {
        action: 'wait', ready: true, candle_time: iso(last.time), close: last.close,
        breakout: lv.breakout[N - 1]!, exit_level: lv.exit[N - 1]!, trend: lv.trend[N - 1]!, atr,
      },
      advice: { candle_time: iso(last.time), prob_up: 0.46 + r() * 0.08, vol_change: volChange, scale: Math.max(0.5, Math.min(1, 1 / volChange)), version: 'contoh' },
      decider: 'agent',
      decision: null,
      position: open && {
        qty: open.qty, entry: open.entry, cost: open.qty * open.entry, take_profit: 0, stop_loss: open.stop, pnl: 0, pnl_pct: 0, opened_at: iso(open.at),
      },
      entries: [], exiting: false, note: '', updated_at: iso(end), error: '',
    },
  }
}

/** Keputusan contoh: makin dekat ke batas beli, makin besar perkiraan keuntungannya. */
function decide(p: PairStatus): Decision {
  const edge = p.position ? 0.6 : Math.max(-0.9, 0.24 - gap(p, buyLevel(p)) / 40)
  const enter = edge > 0.3
  const factor = (name: string, effect: number) => ({ name, effect })
  return {
    candle_time: p.signal.candle_time, enter, stay: edge > -0.51, edge, buy_above: 0.3, sell_below: -0.51, votes: enter ? 0.8 : edge > 0.1 ? 0.3 : 0, votes_stay: edge > -0.4 ? 1 : 0.4,
    factors: [factor('posisi di rentang 30 hari', edge / 2), factor('arah tren 200 hari', p.last > p.signal.trend ? 0.2 : -0.2), factor('gejolak 7 hari', -0.1)], lessons: 208, approved: false,
  }
}

export function demoSource(now = () => Date.now()): Source {
  const started = now()
  // Candle terakhir selalu yang sudah tutup.
  const end = Math.floor(started / 1000 / TF) * TF - TF
  const sims = COINS.map((_, i) => simulate(i, end))
  for (const { status: p } of sims) p.decision = decide(p)
  const live = rng(started | 0)
  const ticks: Tick[][] = sims.map((s, i) => {
    let p = s.status.last
    return Array.from({ length: 180 }, () => (p *= 1 + (live() - 0.5) * COINS[i]![2] * 0.12))
      .reverse()
      .map((v, j) => ({ time: Math.floor(started / 1000) - (180 - j) * 10, price: j === 179 ? s.status.last : v }))
  })
  const sum = (i: number) => sims.reduce((t, s) => t + s.equity[i]!, 0)
  const trades = sims.flatMap((s) => s.trades).sort((a, b) => b.closed_at.localeCompare(a.closed_at))
  let paused = false

  function step() {
    const t = now()
    sims.forEach((s, i) => {
      const line = ticks[i]!
      if (t / 1000 - line[line.length - 1]!.time < 2) return
      const p = s.status
      const next = p.last * (1 + (live() - 0.5) * COINS[i]![2] * 0.12)
      Object.assign(p, { last: next, bid: next, ask: next * 1.0004, updated_at: new Date(t).toISOString() })
      p.high_24h = Math.max(p.high_24h, next)
      p.low_24h = Math.min(p.low_24h, next)
      if (p.position) {
        p.position.pnl = p.position.qty * next - p.position.cost
        p.position.pnl_pct = (p.position.pnl / p.position.cost) * 100
      }
      line.push({ time: Math.floor(t / 1000), price: next })
      if (line.length > 360) line.shift()
    })
  }

  const steps: Step[] = []
  let cycles = 0
  let cycleAt = started - 40_000
  function work() {
    for (; now() - cycleAt >= 10_000; cycleAt += 10_000) {
      const at = cycleAt + 10_000
      const add = (stage: Step['stage'], pair: string, message: string) => steps.push({ seq: (steps[steps.length - 1]?.seq ?? 0) + 1, time: new Date(at).toISOString(), pair, stage, message })
      for (const { status: p } of sims) {
        add('price', p.pair, `Harga ${rupiah(p.last)}, tawaran beli ${rupiah(p.bid)}, tawaran jual ${rupiah(p.ask)}`)
        if (p.position) {
          add('guard', p.pair, `Stop loss ${rupiah(p.position.stop_loss)} aman, harga ${percent((p.last / p.position.stop_loss - 1) * 100)} di atasnya`)
          add('decide', p.pair, `Tahan: dijual bila turun ${percent(-gap(p, sellLevel(p)))} ke ${rupiah(sellLevel(p))}`)
        } else add('decide', p.pair, gap(p, buyLevel(p)) > 0 ? `Tunggu: perlu naik ${percent(gap(p, buyLevel(p)))} ke batas beli ${rupiah(buyLevel(p))}` : 'Tunggu: di atas batas beli, menunggu candle tutup')
      }
      cycles++
      add('cycle', '', 'Siklus selesai: 10 koin diperiksa dalam 0,1 detik')
    }
    if (steps.length > 600) steps.splice(0, steps.length - 600)
  }

  const events: BotEvent[] = sims
    .flatMap(({ status: p }): BotEvent[] => [
      { time: iso(end + TF + 4), pair: p.pair, kind: 'scan', message: `candle baru dinilai: ${p.signal.action}` },
      ...(p.position ? [{ time: p.position.opened_at, pair: p.pair, kind: 'buy' as const, message: 'terbeli, stop loss aktif' }] : []),
    ])
    .concat(trades.slice(0, 6).map((t) => ({ time: t.closed_at, pair: t.pair, kind: 'sell' as const, message: `terjual (${t.reason}), hasil ${signedPercent(t.pnl_pct, 2)}` })))
    .sort((a, b) => b.time.localeCompare(a.time))

  const recommend = (capital: number, mine: boolean): Recommendation => {
    const fits = Math.min(sims.length, Math.floor(capital / 50_000))
    const slot = capital / Math.max(1, fits)
    return {
      state: 'ok', updated_at: new Date(now()).toISOString(), capital, free: capital, slot, min_capital: 50_000, fits,
      items: status().pairs.map((p) => {
        const own = !mine ? 0 : p.pair === 'btc_idr' ? 0.0021 * p.last : p.pair === 'xrp_idr' ? 45 * p.last : 0
        if (own) return { pair: p.pair, action: 'hold' as const, reason: `Jual bila candle tutup di bawah ${rupiah(p.signal.exit_level)}`, amount: 0, qty: 0, stop: p.signal.exit_level, loss: 0, owned: own }
        const dist = (5 * p.signal.atr) / p.ask
        const amount = fits ? Math.max(Math.min(slot, 50_000), slot * Math.min(1, 0.04 / dist)) : 0
        const buy = p.signal.action === 'buy'
        const up = gap(p, buyLevel(p))
        const reason = buy ? 'Harga menembus tertinggi 30 hari dan tren naik' : up > 0 ? `Perlu naik ${percent(up)} ke ${rupiah(buyLevel(p))}` : 'Di atas batas beli, menunggu candle tutup'
        return { pair: p.pair, action: buy ? ('buy' as const) : ('wait' as const), reason, amount, qty: amount / p.ask, stop: p.ask * (1 - dist), loss: amount * (dist + 0.008), owned: 0 }
      }),
    }
  }
  let mode: Status['mode'] = 'paper'
  const modeInfo = (): ModeInfo => ({ mode, next: '', live_block: 'Data contoh tidak terhubung ke Indodax', phrase: 'SAYA PAHAM RESIKONYA', error: '' })
  const status = (): Status => {
    step()
    const pairs = sims.map((s) => structuredClone(s.status))
    const free = sims.reduce((t, s) => t + s.equity[N - 1]!, 0) - pairs.reduce((t, p) => t + (p.position ? p.position.qty * p.signal.close : 0), 0)
    work()
    const equity = free + pairs.reduce((t, p) => t + (p.position ? p.position.qty * p.last : 0), 0)
    const asset = (name: string, amount: number, bot: number, price: number) => ({ asset: name, free: amount, held: 0, bot, price })
    return {
      wallet: [asset('idr', free, 0, 1), ...pairs.flatMap((p) => (p.position ? [asset(p.pair.replace('_idr', ''), p.position.qty, p.position.qty, p.last)] : []))],
      slot: equity / pairs.length,
      cycle: { count: cycles, finished_at: new Date(cycleAt).toISOString(), duration_ms: 90, interval_ms: 10_000 },
      mode, started_at: new Date(started - 9 * 3600_000).toISOString(), timeframe_minutes: 240, paused, halted: false,
      idr_free: free, idr_held: 0, equity,
      day: { date: new Date(started).toISOString().slice(0, 10), start_equity: sum(N - 7), realized: 0 }, pairs,
    }
  }
  const at = (pair: string) => sims.findIndex((s) => s.status.pair === pair)
  return {
    demo: true,
    status: async () => status(),
    candles: async (p) => sims[at(p)]?.candles ?? [],
    ticks: async (p) => [...(ticks[at(p)] ?? [])],
    trace: async (after) => {
      work()
      const last = steps[steps.length - 1]?.seq ?? 0
      return { last, steps: steps.filter((s) => after > last || s.seq > after) }
    },
    events: async () => [...events],
    equity: async (): Promise<EquityPoint[]> =>
      Array.from({ length: 540 }, (_, i) => N - 540 + i).map((i) => ({ time: end - (N - 1 - i) * TF + TF, equity: sum(i) })),
    account: async () => {
      const price = (pair: string) => sims[at(pair)]!.status.last
      return {
        state: 'ok', error: '', updated_at: new Date(now()).toISOString(),
        assets: [
          { asset: 'idr', free: 2_450_000, held: 0, price: 1 },
          { asset: 'btc', free: 0.0021, held: 0, price: price('btc_idr') },
          { asset: 'xrp', free: 35, held: 10, price: price('xrp_idr') },
          { asset: 'doge', free: 0.1, held: 0, price: price('doge_idr') },
        ],
      }
    },
    agent: async () => {
      const score = (ret: number, drawdown: number, sharpe: number, trades: number) => ({ return: ret, drawdown, sharpe, trades })
      const t = Math.floor(started / 1000)
      return {
        mode: 'decide', deciding: true, consent: true, approved: false, lessons: 208, error: '', learned_until: iso(t - 86400), next_lesson: iso(t + 6 * 86400),
        years: [
          { year: '2025', agent: score(-1.7, 10.7, -0.1, 65), trend: score(-1.9, 6.4, -0.25, 40) },
          { year: '2026', agent: score(7.8, 10.3, 0.48, 43), trend: score(3.9, 3.5, 0.54, 24) },
        ],
        recent: { year: '', agent: score(7.7, 14.8, 0.26, 101), trend: score(2, 6.9, 0.13, 64) },
        curve: Array.from({ length: 120 }, (_, i) => ({ time: t - (119 - i) * 6 * 86400, agent: 1 + 0.0777 * (i / 119) + 0.05 * Math.sin(i / 9) * Math.sin((i / 119) * Math.PI), trend: 1 + 0.02 * (i / 119) + 0.025 * Math.sin(i / 11) * Math.sin((i / 119) * Math.PI) })),
      }
    },
    outlook: async () => {
      const row = (horizon: string, skill: number, direction: number, proven: boolean, said: number, happened: number) => ({ horizon, samples: 45_000, skill, direction, said, happened, proven })
      const horizons = [row('15 menit', 11.6, 0.521, true, 11, 11.4), row('1 jam', 6, 0.495, true, 21.8, 20.4), row('4 jam', 6.4, 0.533, true, 37.8, 36.5), row('1 hari', 2.6, 0.538, true, 49.2, 43), row('7 hari', -0.7, 0.512, false, 51.8, 34.6), row('30 hari', -5.3, 0.331, false, 57.1, 26.8)]
      const move = [0.06, 0.2, 0.35, 0.67, 0.88, 0.95]
      const coins = [...status().pairs.map((p) => p.pair), 'sui_idr', 'hype_idr'].map((pair, i) => {
        const lean = 0.06 * Math.sin(i * 2.4 + 1)
        const outlook = horizons.map((h, j) => {
          const gain = Math.round(move[j]! * (0.47 + lean) * 1000) / 1000
          const loss = Math.round(move[j]! * (0.53 - lean) * 1000) / 1000
          return { horizon: h.horizon, gain, loss, flat: 1 - gain - loss, trust: h.proven ? 1 : 0.1 }
        })
        return { pair, core: i < 10, score: outlook[3]!.gain - outlook[3]!.loss, outlook }
      })
      return { enabled: true, updated_at: new Date(now()).toISOString(), error: '', cost: 0.81, lessons: 845, horizons, coins: coins.sort((a, b) => b.score - a.score) }
    },
    scan: async () => {
      const mine: Coin[] = status().pairs.map((p) => ({
        pair: p.pair, last: p.last, volume: p.last * 40 + 2e9, spread: 0.1, stop_pct: (500 * p.signal.atr) / p.last, gap: gap(p, buyLevel(p)), action: p.signal.action, eligible: true, reason: '',
      }))
      const other = (pair: string, last: number, volume: number, stop_pct: number, g: number, action: Coin['action'], reason = ''): Coin => ({ pair, last, volume, spread: 0.3, stop_pct, gap: g, action, eligible: !reason, reason })
      const coins = [...mine,
        other('sui_idr', 41_200, 6.4e8, 11.2, 7.4, 'wait'),
        other('hype_idr', 512_000, 3.1e9, 12.6, 3.1, 'wait'),
        other('pippin_idr', 412, 5.7e9, 38, -4, 'buy', 'Terlalu bergejolak, stop loss 38% dari harga'),
        other('qnt_idr', 1_720_000, 1.9e8, 12.9, 18, 'wait', 'Terlalu sepi, sulit dijual saat harga jatuh'),
        other('usdt_idr', 16_900, 1.1e11, 0.6, 0.8, 'wait', 'Gerak harga terlalu kecil dibanding biaya'),
      ]
      return { mode: 'trade', total: coins.length, scanned: coins.length, updated_at: new Date(now()).toISOString(), coins }
    },
    recommendation: async () => recommend(2_450_000, true),
    plan: async (amount) => recommend(amount, false),
    trades: async () => ({ total: trades.length, wins: trades.filter((t) => t.pnl > 0).length, pnl: trades.reduce((t, x) => t + x.pnl, 0), trades }),
    mode: async () => modeInfo(),
    changeMode: async (m) => {
      if (m !== 'live') mode = m
      return modeInfo()
    },
    setPaused: async (v) => {
      paused = v
      events.unshift({ time: new Date(now()).toISOString(), pair: '', kind: 'info', message: v ? 'pembelian baru dijeda' : 'pembelian baru dilanjutkan' })
    },
  }
}
