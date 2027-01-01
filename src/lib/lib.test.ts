import { afterEach, expect, test, vi } from 'vitest'
import { groupEvents } from '../components/Activity'
import { sortPairs } from '../components/DecisionMap'
import { headline } from '../views/Monitoring'
import { filterSteps } from '../components/LiveLog'
import { headline as advice, sizeWarning, sortSuggestions } from './recommend'
import { headline as agentHeadline, opinion, verdict, votes } from './agent'
import { headline as scanHeadline, pick } from './scan'
import { headline as rankHeadline, rank, reliability } from './outlook'
import { holding, outside, split, summarize } from './capital'
import { demoSource } from './demo'
import { blocked } from './mode'
import { parseAmount, planHeadline, rows, showAmount, totals } from './plan'
import { rupiah, rupiahShort, signedPercent } from './format'
import { type Candle, cleanUrl, httpSource, isExposed, type PairStatus } from './source'
import { buyLevel, conditions, levels, nextDecision, rail, stateOf } from './strategy'

afterEach(() => vi.unstubAllGlobals())

const pair = (o: Partial<PairStatus> = {}, s: Partial<PairStatus['signal']> = {}): PairStatus => ({
  pair: 'btc_idr', last: 100, bid: 100, ask: 100, high_24h: 1, low_24h: 1, advice: null, decider: 'trend', decision: null, position: null, entries: [], exiting: false, note: '', updated_at: '', error: '',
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

test('pembagian modal', async () => {
  const st = await demoSource().status()
  const parts = split(st)
  expect(parts.reduce((t, p) => t + p.share, 0)).toBeCloseTo(1)
  expect(parts.reduce((t, p) => t + p.value, 0)).toBeCloseTo(st.equity, -1)
  expect(parts[parts.length - 1]!.kind).toBe('cash')
  expect(outside(st)).toEqual([])
  const waiting = holding(pair({ entries: [{ price: 100, qty: 3, filled_qty: 1, created_at: '' }] }))
  expect(waiting).toMatchObject({ pending: 200, cost: 0 })
  const own = { ...st, wallet: [{ asset: 'btc', free: 3, held: 1, bot: 1, price: 100 }, { asset: 'pepe', free: 5, held: 0, bot: 0, price: 0 }] }
  expect(outside(own).map((a) => [a.asset, a.qty])).toEqual([['btc', 3], ['pepe', 5]])
  // Bot versi lama belum mengirim wallet.
  expect(outside({ ...st, wallet: undefined as never })).toEqual([])
})

test('log diambil bertahap dan bisa disaring', async () => {
  let t = 1_800_000_000_000
  const s = demoSource(() => t)
  const first = await s.trace(0)
  expect(first.steps.length).toBeGreaterThan(20)
  expect((await s.trace(first.last)).steps).toEqual([])
  t += 10_000
  const next = await s.trace(first.last)
  expect(next.steps[0]!.seq).toBe(first.last + 1)
  expect(next.steps.filter((x) => x.stage === 'cycle')).toHaveLength(1)
  const only = filterSteps(first.steps, 1, 'btc_idr')
  expect(only.length).toBeGreaterThan(0)
  expect(only.every((x) => x.pair === 'btc_idr' && x.stage !== 'price')).toBe(true)
})

test('ringkasan saldo akun', () => {
  const a = (asset: string, free: number, held: number, price: number) => ({ asset, free, held, price })
  const s = summarize([a('idr', 5000, 700, 1), a('btc', 1, 1, 9000), a('doge', 1, 0, 10), a('aneh', 4, 0, 0)])
  expect(s).toMatchObject({ total: 23_710, idr: 5000, held: 700 })
  expect([s.coins, s.small, s.unknown].map((l) => l.map((x) => x.asset))).toEqual([['btc'], ['doge'], ['aneh']])
  expect(summarize([])).toMatchObject({ total: 0, idr: 0, coins: [] })
})

test('rekomendasi', async () => {
  const r = await demoSource().recommendation()
  expect(r.items).toHaveLength(10)
  const s = (pair: string, action: 'buy' | 'sell' | 'hold' | 'wait') => ({ ...r.items[0]!, pair, action, amount: 86_000 })
  expect(sortSuggestions([s('a_idr', 'wait'), s('b_idr', 'hold'), s('c_idr', 'buy')]).map((x) => x.action)).toEqual(['buy', 'hold', 'wait'])
  expect(advice({ ...r, items: [s('trx_idr', 'buy'), s('btc_idr', 'sell')] })).toBe('Beli TRX sekitar Rp86.000. Strategi menyarankan keluar dari BTC.')
  expect(advice({ ...r, items: [s('trx_idr', 'wait')] })).toMatch(/^Jangan membeli dulu/)
  expect(sizeWarning(r)).toBeNull()
  expect(sizeWarning({ ...r, fits: 0 })).toMatch(/mulai bisa membeli dari Rp50\.000/)
  expect(sizeWarning({ ...r, fits: 1 })).toMatch(/satu koin/)
  expect(sizeWarning({ ...r, fits: 4 })).toBeNull()
})

test('pemindai koin', async () => {
  const s = await demoSource().scan()
  const c = (pair: string, eligible: boolean, action: 'buy' | 'wait', gap: number) => ({ ...s.coins[0]!, pair, eligible, action, gap, reason: eligible ? '' : 'x' })
  const list = [c('jauh_idr', true, 'wait', 9), c('pump_idr', false, 'buy', -9), c('dekat_idr', true, 'wait', 2), c('beli_idr', true, 'buy', -1)]
  expect(pick(list, false, '').map((x) => x.pair)).toEqual(['beli_idr', 'dekat_idr', 'jauh_idr'])
  expect(pick(list, true, '').map((x) => x.pair)).toEqual(['beli_idr', 'dekat_idr', 'jauh_idr', 'pump_idr'])
  expect(pick(list, false, ' PUMP').map((x) => x.pair)).toEqual(['pump_idr'])
  expect(scanHeadline({ ...s, coins: list })).toBe('Sinyal beli di BELI.')
  expect(scanHeadline({ ...s, coins: list.slice(0, 3) })).toMatch(/DEKAT paling dekat, perlu naik 2,0%/)
  expect(scanHeadline({ ...s, scanned: 0, coins: [] })).toMatch(/baru dimulai/)
})

test('agen', async () => {
  const src = demoSource()
  const [a, d] = [await src.agent(), (await src.status()).pairs[0]!.decision!]
  expect([opinion({ ...d, enter: true, stay: true }, false), opinion({ ...d, enter: true, stay: true }, true), opinion({ ...d, enter: false, stay: false }, true), opinion({ ...d, enter: false, stay: false }, false)]).toEqual(['beli', 'tahan', 'jual', 'tunggu'])
  expect(votes({ ...d, votes: 0.8, votes_stay: 1 }, false)).toBe('8 dari 10')
  expect(verdict(a)).toMatch(/agen menghasilkan \+7,7% dan strategi tren \+2,0%\. Tetapi penurunan terdalamnya 14,8%/)
  expect(verdict({ ...a, recent: null })).toBeNull()
  expect(agentHeadline(a)).toMatch(/memutuskan sendiri/)
  expect(agentHeadline({ ...a, deciding: false })).toMatch(/hanya membeli bila agen setuju/)
  expect(agentHeadline({ ...a, deciding: false, consent: false })).toMatch(/memakai strategi tren/)
  expect(agentHeadline({ ...a, deciding: false, lessons: 0, curve: [], error: 'x' })).toMatch(/belum berjalan/)
})

test('peringkat peluang', async () => {
  const b = await demoSource().outlook()
  const c = (pair: string, gain: number, loss: number) => ({ pair, core: true, score: null, outlook: [{ horizon: '1 hari', gain, loss, flat: 1 - gain - loss, trust: 1 }] })
  const coins = [c('a_idr', 0.5, 0.45), c('b_idr', 0.35, 0.2), c('c_idr', 0.3, 0.4)]
  expect(rank(coins, '1 hari').map((x) => x.coin.pair)).toEqual(['b_idr', 'a_idr', 'c_idr'])
  expect(rank(coins, '1 jam')).toEqual([])
  expect(rankHeadline({ ...b, coins }, '1 hari')).toMatch(/B paling berpeluang: peluang untung 35,0%, peluang rugi 20,0%/)
  expect(rankHeadline({ ...b, coins: coins.slice(2) }, '1 hari')).toMatch(/semua koin lebih berpeluang rugi/)
  expect(rankHeadline({ ...b, coins: [], error: 'x' }, '1 hari')).toMatch(/belum tersedia/)
  expect(b.horizons.map(reliability)).toEqual([
    'Bisa menebak besar gerakan, arahnya hanya sedikit', 'Bisa menebak besar gerakan, bukan arahnya', 'Bisa menebak besar gerakan, arahnya hanya sedikit',
    'Bisa menebak besar gerakan, arahnya hanya sedikit', 'Tidak lebih baik dari menebak', 'Tidak lebih baik dari menebak',
  ])
})

test('ganti mode', async () => {
  const src = demoSource()
  expect(blocked(await src.mode(), 'live', 'SAYA PAHAM RESIKONYA')).toMatch(/Data contoh/)
  expect((await src.changeMode('watch', '')).mode).toBe('watch')
  expect((await src.status()).mode).toBe('watch')
  const info = { ...(await src.mode()), live_block: '' }
  expect(blocked(info, 'watch', '')).toMatch(/sedang dipakai/)
  expect(blocked(info, 'paper', '')).toBeNull()
  expect(blocked(info, 'live', 'uang')).toMatch(/Ketik SAYA PAHAM RESIKONYA/)
  expect(blocked(info, 'live', ' saya paham resikonya ')).toBeNull()
  expect(blocked({ ...info, next: 'paper' }, 'paper', '')).toMatch(/Sedang berganti ke Simulasi/)
  const calls: RequestInit[] = []
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => (calls.push(init), new Response('{"error":"Ketik dulu"}', { status: 409 })))
  await expect(httpSource('http://x', 't').changeMode('live', 'A')).rejects.toThrow('Ketik dulu')
  expect(calls[0]).toMatchObject({ method: 'POST', body: '{"mode":"live","confirm":"A"}' })
})

test('kalkulator nominal', async () => {
  expect(['Rp200.000', '200000', '', 'abc', '99999999999999999'].map(parseAmount)).toEqual([200_000, 200_000, 0, 0, 1_000_000_000_000])
  expect([showAmount(200_000), showAmount(0)]).toEqual(['200.000', ''])
  const src = demoSource()
  const [r, b] = [await src.plan(250_000), await src.outlook()]
  expect(r).toMatchObject({ capital: 250_000, fits: 5 })
  const s = (pair: string, action: 'buy' | 'wait', amount: number) => ({ ...r.items[0]!, pair, action, amount, loss: amount / 10 })
  const c = (pair: string, gain: number) => ({ ...b.coins[0]!, pair, outlook: [{ horizon: '1 hari', gain, flat: 0, loss: 1 - gain, trust: 1 }] })
  const board = { ...b, coins: [c('a_idr', 0.3), c('b_idr', 0.6)] }
  const plan = { ...r, items: [s('a_idr', 'wait', 50_000), s('x_idr', 'wait', 50_000), s('b_idr', 'wait', 50_000), s('c_idr', 'buy', 60_000)] }
  expect(rows(plan, board).map((x) => x.item.pair)).toEqual(['c_idr', 'b_idr', 'a_idr', 'x_idr'])
  expect(planHeadline(plan, rows(plan, board))).toBe('Beli C Rp60.000.')
  expect(totals(plan)).toEqual({ spend: 60_000, rest: 190_000, loss: 6_000 })
  expect(planHeadline({ ...plan, items: plan.items.slice(0, 2) }, rows({ ...plan, items: plan.items.slice(0, 2) }, null))).toMatch(/^Tunggu dulu/)
  const small = await src.plan(40_000)
  expect(planHeadline(small, rows(small, b))).toMatch(/Belum cukup. Pembelian terkecil Rp50\.000/)
  vi.stubGlobal('fetch', async () => new Response('{"capital":7}'))
  await expect(httpSource('http://x', 't').plan(200_000)).rejects.toThrow(/Perbarui bot/)
})

test('token yang diperbarui langsung dipakai', async () => {
  const seen: string[] = []
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    seen.push((init.headers as { Authorization: string }).Authorization)
    return new Response('{}', { status: seen.length > 1 ? 401 : 200 })
  })
  let token = 'satu'
  const src = httpSource('http://x', () => token)
  await src.mode()
  token = 'dua'
  await expect(src.mode()).rejects.toThrow(/Sesi login habis/)
  expect(seen).toEqual(['Bearer satu', 'Bearer dua'])
})
