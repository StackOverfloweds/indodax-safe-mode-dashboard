import type { components } from './api'

type S = components['schemas']
export type Status = S['Status']
export type PairStatus = S['PairStatus']
export type Candle = S['Candle']
export type Trade = S['Trade']
export type TradeList = S['TradeList']
export type Tick = S['Tick']
export type BotEvent = S['Event']
export type EquityPoint = S['EquityPoint']
export type Step = S['Step']
export type Trace = S['Trace']
export type Asset = S['Asset']
export type Account = S['Account']
export type AccountAsset = S['AccountAsset']
export type Recommendation = S['Recommendation']
export type Suggestion = S['Suggestion']
export type Scan = S['Scan']
export type Coin = S['Coin']
export type Agent = S['Agent']
export type Decision = S['Decision']
export type OutlookBoard = S['OutlookBoard']
export type OutlookCoin = S['OutlookCoin']
export type ModeInfo = S['ModeInfo']
export type Chance = S['Chance']
export type Record = S['Record']

/** Source adalah asal data dashboard: bot sungguhan atau data contoh. */
export interface Source {
  demo: boolean
  status(): Promise<Status>
  candles(pair: string): Promise<Candle[]>
  ticks(pair: string): Promise<Tick[]>
  events(): Promise<BotEvent[]>
  equity(): Promise<EquityPoint[]>
  /** Langkah bot setelah nomor tertentu. */
  trace(after: number): Promise<Trace>
  /** Saldo akun Indodax sungguhan. */
  account(): Promise<Account>
  /** Saran untuk rupiah di akun itu. */
  recommendation(): Promise<Recommendation>
  /** Saran untuk sejumlah uang, terlepas dari saldo akun. */
  plan(amount: number): Promise<Recommendation>
  /** Penilaian semua koin rupiah. */
  scan(): Promise<Scan>
  /** Rapor agen reinforcement learning. */
  agent(): Promise<Agent>
  /** Peringkat peluang untung dan rugi tiap koin. */
  outlook(): Promise<OutlookBoard>
  trades(): Promise<TradeList>
  setPaused(paused: boolean): Promise<void>
  mode(): Promise<ModeInfo>
  /** confirm hanya dipakai untuk mode live. */
  changeMode(mode: Status['mode'], confirm: string): Promise<ModeInfo>
}

export type Problem = 'token' | 'network' | 'old' | 'server'

export class SourceError extends Error {
  constructor(
    readonly problem: Problem,
    message: string,
  ) {
    super(message)
  }
}

/** Mengembalikan alamat dasar yang rapi, atau null bila bukan alamat http. */
export function cleanUrl(input: string): string | null {
  const text = input.trim()
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(text) ? text : `http://${text}`)
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password) return null
    return u.origin + u.pathname.replace(/\/+$/, '')
  } catch {
    return null
  }
}

/** Token hanya aman lewat http bila bot ada di komputer yang sama. */
export function isExposed(url: string): boolean {
  const u = new URL(url)
  return u.protocol === 'http:' && !/^(localhost|127(\.\d+){3}|\[::1\])$/.test(u.hostname)
}

/** token boleh berupa fungsi bila nilainya bisa berganti selama halaman terbuka. */
export function httpSource(base: string, token: string | (() => string)): Source {
  async function call<T>(path: string, method = 'GET', body?: object): Promise<T> {
    let res: Response
    try {
      res = await fetch(`${base}/api/v1${path}`, {
        method,
        headers: { Authorization: `Bearer ${typeof token === 'function' ? token() : token}`, ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      })
    } catch {
      throw new SourceError('network', `Bot di ${base} tidak menjawab.`)
    }
    if (res.status === 401) throw new SourceError('token', typeof token === 'function' ? 'Sesi login habis. Silakan login lagi.' : 'Token ditolak bot.')
    if (res.status === 404 && !path.includes('?')) throw new SourceError('old', 'Versi bot belum mendukung data ini.')
    const answer: unknown = await res.json().catch(() => null)
    if (!res.ok || answer === null) {
      const msg = (answer as { error?: string } | null)?.error
      throw new SourceError(res.status === 404 ? 'old' : 'server', msg ?? `Bot menjawab HTTP ${res.status}.`)
    }
    return answer as T
  }
  const q = encodeURIComponent
  return {
    demo: false,
    status: () => call('/status'),
    candles: (p) => call(`/candles?pair=${q(p)}`),
    ticks: (p) => call(`/ticks?pair=${q(p)}`),
    events: () => call('/events'),
    equity: () => call('/equity'),
    trace: (after) => call('/trace' + (after > 0 ? `?after=${after}` : '')),
    account: () => call('/account'),
    recommendation: () => call('/recommendation'),
    plan: async (amount) => {
      const r = await call<Recommendation>(`/recommendation?amount=${amount}`)
      // Bot lama mengabaikan amount dan menjawab untuk saldo akun.
      if (r.capital !== amount) throw new SourceError('old', 'Perbarui bot untuk memakai kalkulator ini: make restart.')
      return r
    },
    scan: () => call('/scan'),
    agent: () => call('/agent'),
    outlook: () => call('/outlook'),
    trades: () => call('/trades?limit=200'),
    setPaused: async (v) => void (await call(`/entries/${v ? 'pause' : 'resume'}`, 'POST')),
    mode: () => call('/mode'),
    changeMode: (mode, confirm) => call('/mode', 'POST', { mode, confirm }),
  }
}
