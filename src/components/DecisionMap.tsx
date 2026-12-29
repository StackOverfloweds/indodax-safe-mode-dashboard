import { coin, percent, rupiahShort, signedPercent } from '../lib/format'
import { byAgent } from '../lib/agent'
import type { PairStatus } from '../lib/source'
import { buyLevel, gap, rail, sellLevel, stateOf } from '../lib/strategy'
import { StateMark } from './StateMark'

const pct = (v: number) => `${v * 100}%`

/** Yang butuh perhatian di atas: posisi terbuka, lalu yang paling dekat ke batas beli. */
export function sortPairs(pairs: PairStatus[]): PairStatus[] {
  const rank = (p: PairStatus) => {
    const s = stateOf(p)
    return s === 'jual' ? 0 : s === 'beli' ? 1 : s === 'tahan' ? 2 : s === 'tunggu' ? 3 : 4
  }
  const near = (p: PairStatus) => (stateOf(p) === 'baca' ? 0 : gap(p, p.position ? sellLevel(p) : buyLevel(p)) * (p.position ? -1 : 1))
  return [...pairs].sort((a, b) => rank(a) - rank(b) || near(a) - near(b) || a.pair.localeCompare(b.pair))
}

export function DecisionMap({ pairs, selected, onSelect }: { pairs: PairStatus[]; selected: string; onSelect(p: string): void }) {
  return (
    <section className="panel map">
      <div className="panel-head">
        <h2>Peta keputusan</h2>
        <ul className="legend">
          <li><i className="key sell" />Batas jual</li>
          {pairs.some((p) => p.position) && <li><i className="key stop" />Stop loss</li>}
          <li><i className="key trend" />Rata-rata 200 hari</li>
          <li><i className="key buy" />Batas beli</li>
        </ul>
      </div>
      {pairs.some(byAgent) && <p className="muted">Garis batas berasal dari strategi tren. Keputusan beli dan jual koin utama diambil agen.</p>}
      <ul className="rails">
        {sortPairs(pairs).map((p) => (
          <li key={p.pair}>
            <button className="rail-row" aria-pressed={p.pair === selected} onClick={() => onSelect(p.pair)}>
              <strong className="rail-coin">{coin(p.pair)}</strong>
              <span className="rail-price">{p.last > 0 ? rupiahShort(p.last) : '-'}</span>
              <StateMark state={stateOf(p)} />
              <Track p={p} />
              <span className="rail-gap">{describe(p)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Track({ p }: { p: PairStatus }) {
  const r = rail(p)
  if (!r) return <span className="track empty" />
  const from = r.entry === null ? null : Math.min(r.entry, r.price)
  return (
    <span className="track" aria-hidden="true">
      <i className="line" />
      {from !== null && <i className={p.position!.pnl >= 0 ? 'run gain' : 'run loss'} style={{ left: pct(from), width: pct(Math.abs(r.price - r.entry!)) }} />}
      <i className="mark trend" style={{ left: pct(r.trend) }} />
      <i className="mark sell" style={{ left: pct(r.sell) }} />
      <i className="mark buy" style={{ left: pct(r.buy) }} />
      {r.stop !== null && <i className="mark stop" style={{ left: pct(r.stop) }} />}
      <i className="price" style={{ left: pct(r.price) }} />
    </span>
  )
}

function describe(p: PairStatus): string {
  if (stateOf(p) === 'baca') return p.error ? 'Data belum terbaca' : 'Mengumpulkan data'
  if (byAgent(p)) return p.position ? `${signedPercent(p.position.pnl_pct)}, ${p.decision!.stay ? 'agen memilih menahan' : 'agen memilih keluar'}` : p.decision!.enter ? 'Agen memilih membeli' : `Agen: keuntungan ${signedPercent(p.decision!.edge, 2)}, butuh ${signedPercent(p.decision!.buy_above, 2)}`
  if (p.decider === 'pending') return 'Menunggu keputusan agen'
  if (p.position) return `${signedPercent(p.position.pnl_pct)}, jual bila turun ${percent(Math.max(0, -gap(p, sellLevel(p))))}`
  const g = gap(p, buyLevel(p))
  return g <= 0 ? 'Di atas batas beli, menunggu candle tutup' : `Perlu naik ${percent(g)} untuk beli`
}
