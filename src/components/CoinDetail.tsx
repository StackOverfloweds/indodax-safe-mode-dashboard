import { clock, coin, duration, percent, qty, rupiah, signedPercent, signedRupiah } from '../lib/format'
import { byAgent, reason } from '../lib/agent'
import type { PairStatus, Source, Status, Trade } from '../lib/source'
import type { Theme } from '../lib/storage'
import { buyLevel, conditions, gap, sellLevel, stateOf } from '../lib/strategy'
import { useCoin, useNow } from '../lib/useBot'
import { CoinChart } from './CoinChart'
import { LineChart } from './LineChart'
import { StateMark } from './StateMark'

interface Props {
  source: Source
  status: Status
  p: PairStatus
  trades: Trade[]
  theme: Theme
}

export function CoinDetail({ source, status, p, trades, theme }: Props) {
  const { candles, ticks } = useCoin(source, status, p.pair)
  const mine = trades.filter((t) => t.pair === p.pair)
  const checks = conditions(p)
  return (
    <section className="panel detail" aria-label={`Rincian ${coin(p.pair)}`}>
      <div className="detail-head">
        <h2>{coin(p.pair)}</h2>
        {/* key memulai ulang animasi setiap harga berubah */}
        <p key={p.last} className="live-price">{p.last > 0 ? rupiah(p.last) : '-'}</p>
        <StateMark state={stateOf(p)} />
      </div>
      <p className="why">{explain(p, status)}</p>
      <CoinChart key={p.pair} p={p} candles={candles} trades={mine} theme={theme} />
      <div className="detail-cols">
        <div>
          <h3>{byAgent(p) ? 'Menurut strategi tren (pembanding)' : p.position ? 'Alasan masih ditahan' : 'Syarat beli'}</h3>
          <ul className="checks">
            {checks.map((c) => (
              <li key={c.label} className={c.met ? 'met' : 'unmet'}>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d={c.met ? 'M3 8.5 6.5 12 13 4.5' : 'M4 4l8 8M12 4l-8 8'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span>
                  {c.label}
                  <small>
                    {rupiah(c.level)}, {percent(Math.abs(c.distance))} {c.distance > 0 ? 'di atas' : 'di bawah'} harga sekarang
                  </small>
                </span>
                <span className="sr">{c.met ? 'terpenuhi' : 'belum terpenuhi'}</span>
              </li>
            ))}
            {checks.length === 0 && <li className="muted">Belum cukup data untuk menilai.</li>}
          </ul>
          {p.position && <Position p={p} />}
          {p.advice && (
            <p className="muted advice">
              Prediksi model: gejolak 7 hari ke depan {signedPercent((p.advice.vol_change - 1) * 100)} dibanding sekarang.
            </p>
          )}
        </div>
        <div>
          <h3>Harga satu jam terakhir</h3>
          {ticks.length > 1 ? (
            <LineChart points={ticks.map((t) => ({ time: t.time * 1000, value: t.price }))} height={170} format={rupiah} formatTime={clock} label={`Harga ${coin(p.pair)}`} />
          ) : (
            <p className="muted">Garis muncul setelah bot membaca harga beberapa kali.</p>
          )}
        </div>
      </div>
    </section>
  )
}

function Position({ p }: { p: PairStatus }) {
  const now = useNow(30_000)
  const x = p.position!
  return (
    <dl className="facts">
      <div><dt>Hasil sementara</dt><dd className={x.pnl >= 0 ? 'gain' : 'loss'}>{signedRupiah(x.pnl)} ({signedPercent(x.pnl_pct, 2)})</dd></div>
      <div><dt>Harga beli</dt><dd>{rupiah(x.entry)}</dd></div>
      <div><dt>Jumlah</dt><dd>{qty(x.qty)}</dd></div>
      <div><dt>Ditahan selama</dt><dd>{duration(now - Date.parse(x.opened_at))}</dd></div>
    </dl>
  )
}

function explain(p: PairStatus, status: Status): string {
  if (p.error) return p.error
  const s = stateOf(p)
  if (s === 'baca') return 'Bot sedang mengumpulkan candle dan harga. Belum ada keputusan sampai datanya cukup.'
  if (p.exiting) return 'Bot sedang menjual posisi ini.'
  if (p.entries.length > 0) return 'Order beli sudah dikirim dan menunggu terisi.'
  if (byAgent(p)) {
    const d = p.decision!
    if (p.position) return d.stay ? `Agen memilih tetap memegang. Stop loss tetap berlaku di ${rupiah(p.position.stop_loss)}.` : 'Agen memutuskan keluar. Bot akan menjual posisi ini.'
    if (s === 'beli') return p.note ? `Agen ingin membeli tetapi dilewati: ${p.note}.` : 'Agen memutuskan membeli pada candle terakhir.'
    return `Belum dibeli. ${reason(d, false)}.`
  }
  if (p.decider === 'pending') return 'Menunggu keputusan agen untuk candle terbaru.'
  if (p.position) {
    if (s === 'jual') return 'Tren berakhir. Bot akan menjual posisi ini.'
    return `Ditahan selama tren naik berlanjut. Bot menjual bila harga turun ${percent(Math.max(0, -gap(p, sellLevel(p))))} ke ${rupiah(sellLevel(p))}.`
  }
  if (s === 'beli') return p.note ? `Sinyal beli muncul tetapi dilewati: ${p.note}.` : 'Sinyal beli muncul pada candle terakhir.'
  const g = gap(p, buyLevel(p))
  if (g <= 0) return 'Harga sudah di atas batas beli. Bot baru membeli bila candle ini juga tutup di atasnya.'
  const paused = status.paused ? ' Pembelian sedang dijeda.' : ''
  return `Belum dibeli karena harga masih ${percent(g)} di bawah batas beli ${rupiah(buyLevel(p))}.${paused}`
}
