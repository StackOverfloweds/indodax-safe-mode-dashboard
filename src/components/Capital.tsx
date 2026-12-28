import { holding, outside, type Part, split } from '../lib/capital'
import { coin, percent, qty, rupiah, signedPercent, signedRupiah } from '../lib/format'
import type { Status } from '../lib/source'
import { useWidth } from './LineChart'

const name = (p: Part) => (p.kind === 'coin' ? coin(p.id) : p.kind === 'cash' ? 'Tunai' : 'Di order beli')

export function Capital({ status, demo, onSelect }: { status: Status; demo: boolean; onSelect(pair: string): void }) {
  const parts = split(status)
  const holdings = status.pairs.map(holding)
  const filled = holdings.filter((h) => h.cost > 0 || h.pending > 0)
  const other = outside(status)
  const sum = (kind: Part['kind']) => parts.filter((p) => p.kind === kind).reduce((t, p) => t + p.value, 0)
  const invested = sum('coin')
  return (
    <section className="panel capital">
      <div className="panel-head">
        <h2>{status.mode === 'paper' && !demo ? 'Modal simulasi dan pembagiannya' : 'Saldo dan pembagian modal'}</h2>
        <p className="muted">
          {demo ? 'Data contoh' : status.mode === 'live' ? 'Saldo akun Indodax' : 'Saldo simulasi, bukan saldo akun Indodax Anda'}
        </p>
      </div>
      <dl className="balances">
        <div><dt>Tunai, siap dipakai</dt><dd>{rupiah(status.idr_free)}</dd></div>
        <div><dt>Tertahan di order beli</dt><dd>{rupiah(status.idr_held)}</dd></div>
        <div><dt>Sudah menjadi koin</dt><dd>{rupiah(invested)}</dd></div>
      </dl>
      {parts.length > 0 && <Bar parts={parts} />}
      <h3>
        {filled.length === 0
          ? 'Belum ada koin yang dibeli'
          : `Masuk ke ${filled.length} dari ${status.pairs.length} koin`}
      </h3>
      {status.slot > 0 && (
        <p className="muted">
          Bot memasukkan paling banyak {rupiah(status.slot)} ke satu koin, dan lebih sedikit bila koinnya bergejolak.
        </p>
      )}
      <ul className="slots">
        {holdings
          .map((h) => ({ h, used: h.cost + h.pending }))
          .sort((a, b) => b.used - a.used)
          .map(({ h, used }) => (
            <li key={h.pair}>
              <button className={used > 0 ? 'slot' : 'slot empty'} onClick={() => onSelect(h.pair)}>
                <strong>{coin(h.pair)}</strong>
                <span>{used > 0 ? rupiah(used) : 'Kosong'}</span>
                <span className="slot-fill" aria-hidden="true">
                  <i className="own" style={{ width: fill(h.cost, status.slot) }} />
                  <i className="wait" style={{ width: fill(h.pending, status.slot) }} />
                </span>
                {used > 0 && (
                  <small>
                    {h.cost > 0 && (
                      <>
                        Kini {rupiah(h.value)} <span className={h.pnl >= 0 ? 'gain' : 'loss'}>{signedRupiah(h.pnl)} ({signedPercent(h.pnlPct)})</span>
                      </>
                    )}
                    {h.pending > 0 && <> {rupiah(h.pending)} menunggu terisi</>}
                  </small>
                )}
              </button>
            </li>
          ))}
      </ul>
      {other.length > 0 && (
        <p className="muted outside">
          Koin lain di akun, tidak disentuh bot: {other.map((a) => `${qty(a.qty)} ${a.asset.toUpperCase()}${a.price > 0 ? ` (${rupiah(a.qty * a.price)})` : ''}`).join(', ')}
        </p>
      )}
    </section>
  )
}

const fill = (v: number, slot: number) => `${slot > 0 ? Math.min(100, (v / slot) * 100) : 0}%`

/** Satu batang utuh; bagian yang terlalu sempit diterangkan lewat keterangan dan daftar koin. */
function Bar({ parts }: { parts: Part[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const text = parts.map((p) => `${name(p)} ${percent(p.share * 100)}`)
  return (
    <div className="split" ref={ref} role="img" aria-label={`Pembagian modal: ${text.join(', ')}`}>
      {parts.map((p, i) => {
        const room = p.share * width
        return (
          <span key={p.id} className={`part ${p.kind}`} style={{ flexGrow: p.share }} title={`${text[i]}, ${rupiah(p.value)}`}>
            {room > 108 ? text[i] : room > 48 && name(p).length < 6 ? name(p) : ''}
          </span>
        )
      })}
    </div>
  )
}
