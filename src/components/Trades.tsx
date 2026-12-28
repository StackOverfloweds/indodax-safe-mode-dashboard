import { useState } from 'react'
import { coin, date, percent, rupiah, signedPercent, signedRupiah } from '../lib/format'
import type { Trade, TradeList } from '../lib/source'
import { useWidth } from './LineChart'

const REASON: Record<Trade['reason'], string> = { take_profit: 'Take profit', stop_loss: 'Stop loss', trend_exit: 'Tren berakhir' }
const PAGE = 10

export function Trades({ list }: { list: TradeList | null }) {
  const [shown, setShown] = useState(PAGE)
  if (!list || list.total === 0)
    return (
      <section className="panel trades">
        <h2>Hasil jual beli</h2>
        <p className="muted">Belum ada posisi yang ditutup. Strategi ini hanya bertransaksi beberapa kali per koin per tahun, jadi menunggu lama adalah hal wajar.</p>
      </section>
    )
  return (
    <section className="panel trades">
      <div className="panel-head">
        <h2>Hasil jual beli</h2>
        <p>
          {list.wins} dari {list.total} untung ({percent((list.wins / list.total) * 100)}), total <b className={list.pnl >= 0 ? 'gain' : 'loss'}>{signedRupiah(list.pnl)}</b>
        </p>
      </div>
      <Bars trades={list.trades} />
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabel hasil jual beli">
        <table>
          <thead>
            <tr><th>Koin</th><th>Beli</th><th>Jual</th><th className="num">Harga beli</th><th className="num">Harga jual</th><th className="num">Hasil</th><th>Alasan jual</th></tr>
          </thead>
          <tbody>
            {list.trades.slice(0, shown).map((t) => (
              <tr key={t.id}>
                <td><strong>{coin(t.pair)}</strong></td>
                <td>{date(Date.parse(t.opened_at))}</td>
                <td>{date(Date.parse(t.closed_at))}</td>
                <td className="num">{rupiah(t.entry)}</td>
                <td className="num">{t.estimated && 'sekitar '}{rupiah(t.exit)}</td>
                <td className={`num ${t.pnl >= 0 ? 'gain' : 'loss'}`}>{signedRupiah(t.pnl)} ({signedPercent(t.pnl_pct)})</td>
                <td>{REASON[t.reason]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown < list.trades.length && <button className="button" onClick={() => setShown(shown + 25)}>Tampilkan lebih banyak</button>}
    </section>
  )
}

/** Persentase hasil setiap trade, terlama di kiri. */
function Bars({ trades }: { trades: Trade[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const height = 150
  const fit = Math.max(1, Math.floor(width / 14))
  const list = trades.slice(0, fit).reverse()
  const hi = Math.max(1, ...list.map((t) => t.pnl_pct)) * 1.12
  const lo = Math.min(-1, ...list.map((t) => t.pnl_pct)) * 1.12
  const y = (v: number) => ((hi - v) / (hi - lo)) * height
  const slot = Math.min(36, width / Math.max(1, list.length))
  const w = Math.min(24, slot - 2)
  const at = hover === null ? null : list[hover]
  return (
    <div className="linechart" ref={ref} style={{ height }} onPointerLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`Hasil ${list.length} trade terakhir; rinciannya di tabel`}>
          {list.map((t, i) => {
            const up = t.pnl_pct >= 0
            const h = Math.max(2, Math.abs(y(t.pnl_pct) - y(0)))
            const r = Math.min(4, h, w / 2)
            const x = i * slot + (slot - w) / 2
            const d = up
              ? `M${x} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`
              : `M${x} ${y(0)}v${h - r}q0 ${r} ${r} ${r}h${w - 2 * r}q${r} 0 ${r} ${-r}v${-(h - r)}z`
            return (
              <g key={t.id} onPointerEnter={() => setHover(i)}>
                <rect x={i * slot} width={slot} height={height} fill="transparent" />
                <path d={d} fill={up ? 'var(--good)' : 'var(--bad)'} opacity={hover === null || hover === i ? 1 : 0.45} />
              </g>
            )
          })}
          <line x1="0" x2={width} y1={y(0)} y2={y(0)} stroke="var(--ink-3)" />
        </svg>
      )}
      {at && (
        <div className="tip" style={{ left: Math.min(Math.max((hover! + 0.5) * slot, 80), width - 80), top: 0 }}>
          <strong>{coin(at.pair)} {signedPercent(at.pnl_pct)}</strong>
          {signedRupiah(at.pnl)}, {date(Date.parse(at.closed_at))}
        </div>
      )}
    </div>
  )
}
