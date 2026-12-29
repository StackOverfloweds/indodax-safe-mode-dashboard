import { useCallback, useEffect, useRef, useState } from 'react'
import type { Account, Agent, BotEvent, Candle, EquityPoint, OutlookBoard, Recommendation, Scan, Source, Status, Step, Tick, TradeList } from './source'
import { SourceError } from './source'

/**
 * Menjalankan task berulang selama tab terlihat. Putaran berikutnya baru dijadwalkan
 * setelah yang sekarang selesai, sehingga permintaan tidak menumpuk.
 */
function usePoll(task: () => Promise<void>, every: number, key: unknown) {
  const latest = useRef(task)
  latest.current = task
  useEffect(() => {
    let timer = 0
    let alive = true
    let running = false
    const run = async () => {
      if (!alive || running || document.hidden) return
      running = true
      clearTimeout(timer)
      await latest.current().catch(() => undefined)
      running = false
      if (alive) timer = window.setTimeout(run, every)
    }
    void run()
    document.addEventListener('visibilitychange', run)
    return () => {
      alive = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', run)
    }
  }, [every, key])
}

export interface BotData {
  status: Status | null
  events: BotEvent[]
  equity: EquityPoint[]
  trades: TradeList | null
  /** Waktu jawaban terakhir dari bot. */
  lastOk: number | null
  error: SourceError | null
  /** Bot belum punya endpoint riwayat. */
  outdated: boolean
  setPaused(paused: boolean): Promise<void>
}

const EMPTY = { status: null, events: [], equity: [], trades: null, lastOk: null, error: null, outdated: false }

export function useBot(source: Source | null): BotData {
  const [data, setData] = useState<Omit<BotData, 'setPaused'>>(EMPTY)
  const current = useRef(source)
  current.current = source

  useEffect(() => setData(EMPTY), [source])

  const load = useCallback(async <T,>(from: Source | null, get: (s: Source) => Promise<T>, put: (v: T) => Partial<BotData>) => {
    if (!from) return
    try {
      const v = await get(from)
      if (current.current === from) setData((d) => ({ ...d, ...put(v) }))
    } catch (e) {
      if (current.current !== from || !(e instanceof SourceError)) return
      if (e.problem === 'old') setData((d) => ({ ...d, outdated: true }))
      else setData((d) => ({ ...d, error: e }))
    }
  }, [])

  const status = () => load(source, (s) => s.status(), (v) => ({ status: v, lastOk: Date.now(), error: null }))
  usePoll(status, 2000, source)
  usePoll(() => load(source, (s) => s.events(), (events) => ({ events })), 5000, source)
  usePoll(
    async () => {
      await Promise.all([load(source, (s) => s.trades(), (trades) => ({ trades })), load(source, (s) => s.equity(), (equity) => ({ equity }))])
    },
    15000,
    source,
  )

  const setPaused = async (paused: boolean) => {
    if (!source) return
    await source.setPaused(paused)
    await status()
  }
  return { ...data, setPaused }
}

/** Candle dan harga satu koin. Harga terbaru disambung dari status agar tidak menunggu putaran berikutnya. */
export function useCoin(source: Source | null, status: Status | null, pair: string) {
  const p = status?.pairs.find((x) => x.pair === pair)
  const candleTime = p?.signal.ready ? p.signal.candle_time : ''
  const [candles, setCandles] = useState<{ pair: string; list: Candle[] }>({ pair: '', list: [] })
  const [ticks, setTicks] = useState<{ pair: string; list: Tick[] }>({ pair: '', list: [] })

  useEffect(() => {
    if (!source || !pair || !candleTime) return
    let alive = true
    source.candles(pair).then(
      (list) => alive && setCandles({ pair, list }),
      () => undefined,
    )
    return () => {
      alive = false
    }
  }, [source, pair, candleTime])

  useEffect(() => {
    if (!source || !pair) return
    let alive = true
    source.ticks(pair).then(
      (list) => alive && setTicks({ pair, list }),
      () => alive && setTicks({ pair, list: [] }),
    )
    return () => {
      alive = false
    }
  }, [source, pair])

  const last = p?.last ?? 0
  const time = p ? Math.floor(Date.parse(p.updated_at) / 1000) : 0
  useEffect(() => {
    if (last <= 0 || time <= 0) return
    setTicks((t) => {
      const end = t.list[t.list.length - 1]
      if (t.pair !== pair || (end && time <= end.time)) return t
      return { pair, list: [...t.list.slice(-359), { time, price: last }] }
    })
  }, [pair, last, time])

  return {
    candles: candles.pair === pair ? candles.list : [],
    ticks: ticks.pair === pair ? ticks.list : [],
  }
}

const MAX_STEPS = 1200

/** Log langkah bot, diambil bertahap. Dimulai dari awal bila bot dimulai ulang. */
export function useTrace(source: Source, startedAt: string, supported: boolean): Step[] {
  const [steps, setSteps] = useState<Step[]>([])
  const last = useRef(0)
  const key = useRef<unknown>(null)
  // Harus sebelum usePoll agar permintaan pertama memakai kunci yang baru.
  useEffect(() => {
    key.current = {}
    last.current = 0
    setSteps([])
  }, [source, startedAt])
  usePoll(
    async () => {
      if (!supported) return
      const id = key.current
      const after = last.current
      const t = await source.trace(after)
      if (id !== key.current) return
      last.current = t.last
      if (t.last < after || after === 0) setSteps(t.steps)
      else if (t.steps.length) setSteps((s) => [...s, ...t.steps].slice(-MAX_STEPS))
    },
    1000,
    source,
  )
  return steps
}

/** Data tambahan; null selama belum terjawab atau bila bot belum mendukungnya. */
function useExtra<T>(source: Source, get: (s: Source) => Promise<T>, every = 10_000): T | null {
  const [state, setState] = useState<{ from: Source; value: T } | null>(null)
  const old = useRef<Source | null>(null)
  usePoll(
    async () => {
      if (old.current === source) return
      try {
        const value = await get(source)
        setState({ from: source, value })
      } catch (e) {
        if (e instanceof SourceError && e.problem === 'old') old.current = source
      }
    },
    every,
    source,
  )
  return state?.from === source ? state.value : null
}

export const useAccount = (source: Source): Account | null => useExtra(source, (s) => s.account())
export const useRecommendation = (source: Source): Recommendation | null => useExtra(source, (s) => s.recommendation())
export const useScan = (source: Source): Scan | null => useExtra(source, (s) => s.scan(), 20_000)
export const useAgent = (source: Source): Agent | null => useExtra(source, (s) => s.agent(), 20_000)

export const useOutlook = (source: Source): OutlookBoard | null => useExtra(source, (s) => s.outlook(), 20_000)

/** Saran untuk sejumlah uang; diperbarui berkala. */
export function usePlan(source: Source, amount: number): { plan: Recommendation | null; error: string } {
  const [state, setState] = useState<{ from: Source; amount: number; plan: Recommendation | null; error: string } | null>(null)
  usePoll(
    async () => {
      if (amount <= 0) return
      try {
        const plan = await source.plan(amount)
        setState({ from: source, amount, plan, error: '' })
      } catch (e) {
        const error = e instanceof Error ? e.message : 'Gagal menghitung.'
        setState((s) => ({ from: source, amount, plan: s?.from === source && s.amount === amount ? s.plan : null, error }))
      }
    },
    15_000,
    `${source.demo}:${amount}`,
  )
  return state?.from === source && state.amount === amount ? state : { plan: null, error: '' }
}

export function useNow(every = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(t)
  }, [every])
  return now
}
