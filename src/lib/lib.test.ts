import { afterEach, expect, test, vi } from 'vitest'
import { groupEvents } from '../components/Activity'
import { sortPairs } from '../components/DecisionMap'
import { headline } from '../views/Monitoring'
import { demoSource } from './demo'
import { rupiah, rupiahShort, signedPercent } from './format'
import { type Candle, cleanUrl, httpSource, isExposed, type PairStatus } from './source'
import { buyLevel, conditions, levels, nextDecision, rail, stateOf } from './strategy'

afterEach(() => vi.unstubAllGlobals())

const pair = (o: Partial<PairStatus> = {}, s: Partial<PairStatus['signal']> = {}): PairStatus => ({
  pair: 'btc_idr', last: 100, bid: 100, ask: 100, high_24h: 1, low_24h: 1, advice: null, position: null, entries: [], exiting: false, note: '', updated_at: '', error: '',
  signal: { action: 'wait', ready: true, candle_time: '2026-12-28T08:00:00Z', close: 100, breakout: 120, exit_level: 80, trend: 130, atr: 1, ...s },
  ...o,
})
const position = { qty: 1, entry: 95, cost: 95, take_profit: 0, stop_loss: 70, pnl: 5, pnl_pct: 5, opened_at: '2026-12-01T00:00:00Z' }

test('keadaan koin', () => {
  expect(stateOf(pair())).toBe('tunggu')
  expect(stateOf(pair({ last: 0 }))).toBe('baca')
  expect(stateOf(pair({}, { ready: false }))).toBe('baca')
  expect(stateOf(pair({}, { action: 'buy' }))).toBe('beli')
  expect(stateOf(pair({}, { action: 'sell' }))).toBe('tunggu')
  expect(stateOf(pair({ position }))).toBe('tahan')
  expect(stateOf(pair({ position }, { action: 'sell' }))).toBe('jual')
  // Posisi tetap terlihat walau sinyal belum siap, misalnya sesaat setelah restart.
  expect(stateOf(pair({ position }, { ready: false }))).toBe('tahan')
})

test('batas beli adalah yang tertinggi dari dua syarat', () => {
  expect(buyLevel(pair())).toBe(130)
  expect(conditions(pair({ last: 125 })).map((c) => c.met)).toEqual([true, false])
  expect(conditions(pair({ position })).every((c) => c.met)).toBe(true)
})

test('penanda lintasan tetap di dalam dan berurutan', () => {
  const r = rail(pair({ position }))!
  expect(r.stop).toBeLessThan(r.sell)
  expect(r.sell).toBeLessThan(r.price)
  expect(r.price).toBeLessThan(r.buy)
  expect(rail(pair({ last: 1e9 }))!.price).toBe(1)
  expect(rail(pair({}, { ready: false }))).toBeNull()
})

test('garis keputusan hanya memakai candle sebelumnya', () => {
  const cs: Candle[] = Array.from({ length: 1300 }, (_, i) => ({ time: i, open: i, high: i + 1, low: i, close: i, volume: 1 }))
  const l = levels(cs)
  expect(l.breakout[179]).toBeNull()
  expect(l.breakout[180]).toBe(180)
  expect(l.exit[1299]).toBe(1239)
  expect(l.trend[1198]).toBeNull()
  expect(l.trend[1299]).toBeCloseTo((100 + 1299) / 2)
})

test('penilaian berikutnya saat candle yang sedang berjalan tutup', () => {
  expect(new Date(nextDecision([pair()], 240)!).toISOString()).toBe('2026-12-28T16:00:00.000Z')
  expect(nextDecision([pair({}, { ready: false })], 240)).toBeNull()
})

test('judul dan urutan', () => {
  expect(headline([pair()])).toContain('perlu naik 30,0%')
  expect(headline([pair({ position }), pair({ pair: 'eth_idr' })])).toBe('Menahan BTC.')
  expect(headline([pair({ last: 0 })])).toBe('Bot sedang membaca data pasar.')
  expect(sortPairs([pair(), pair({ pair: 'eth_idr', last: 129 }), pair({ pair: 'sol_idr', position })]).map((p) => p.pair)).toEqual(['sol_idr', 'eth_idr', 'btc_idr'])
})

test('format rupiah', () => {
  expect(rupiah(1234567)).toBe('Rp1.234.567')
  expect(rupiah(-2500)).toBe('-Rp2.500')
  expect(rupiah(0.1234)).toBe('Rp0,1234')
  expect(rupiahShort(895350000)).toBe('Rp895,35 jt')
  expect(signedPercent(-0.01)).toBe('0,0%')
  expect(signedPercent(4.44)).toBe('+4,4%')
})

test('alamat bot', () => {
  expect(cleanUrl('127.0.0.1:8080/')).toBe('http://127.0.0.1:8080')
  expect(cleanUrl('https://bot.contoh.id/api/')).toBe('https://bot.contoh.id/api')
  for (const bad of ['', 'javascript://x', 'ftp://x', 'http://a:b@x', 'http://']) expect(cleanUrl(bad)).toBeNull()
  expect(isExposed('http://127.0.0.1:8080')).toBe(false)
  expect(isExposed('http://192.168.1.2:8080')).toBe(true)
  expect(isExposed('https://bot.contoh.id')).toBe(false)
})

test('kesalahan bot dibedakan', async () => {
  const s = httpSource('http://x', 't')
  const reply = (code: number, body = '{}') => vi.stubGlobal('fetch', async () => new Response(body, { status: code }))
  reply(401)
  await expect(s.status()).rejects.toMatchObject({ problem: 'token' })
  reply(404, '404 page not found')
  await expect(s.events()).rejects.toMatchObject({ problem: 'old' })
  reply(500, '{"error":"rusak"}')
  await expect(s.status()).rejects.toMatchObject({ problem: 'server', message: 'rusak' })
  vi.stubGlobal('fetch', async () => Promise.reject(new TypeError()))
  await expect(s.status()).rejects.toMatchObject({ problem: 'network' })
})

test('penilaian serentak digabung', () => {
  const e = (p: string, message: string, time = '2026-12-28T08:00:00Z') => ({ time, pair: p, kind: 'scan' as const, message })
  const g = groupEvents([e('a', 'x'), e('b', 'x'), e('c', 'y'), e('d', 'y', '2026-12-28T04:00:00Z')])
  expect(g.map((x) => x.pairs)).toEqual([['a', 'b'], ['c'], ['d']])
})

test('data contoh konsisten', async () => {
  const s = demoSource()
  const st = await s.status()
  const states = st.pairs.map(stateOf)
  expect(states).toContain('tahan')
  expect(states).toContain('tunggu')
  expect(st.pairs.every((p) => p.signal.ready && Number.isFinite(p.signal.trend))).toBe(true)
  const t = await s.trades()
  expect(t.total).toBeGreaterThan(10)
  const eq = await s.equity()
  expect(Math.abs(st.equity / eq[eq.length - 1]!.equity - 1)).toBeLessThan(0.02)
})
