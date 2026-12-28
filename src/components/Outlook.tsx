import { coin, signedPercent } from '../lib/format'
import type { PairStatus } from '../lib/source'

/** Perkiraan gejolak dari model deep learning, dibanding gejolak sekarang. */
export function Outlook({ pairs, onSelect }: { pairs: PairStatus[]; onSelect(p: string): void }) {
  const list = pairs.flatMap((p) => (p.advice ? [{ pair: p.pair, v: (p.advice.vol_change - 1) * 100 }] : [])).sort((a, b) => b.v - a.v)
  const max = Math.max(10, ...list.map((x) => Math.abs(x.v)))
  return (
    <section className="panel outlook">
      <h2>Perkiraan gejolak 7 hari</h2>
      {list.length === 0 ? (
        <p className="muted">Layanan prediksi tidak berjalan. Bot tetap bekerja tanpanya.</p>
      ) : (
        <>
          <ul className="swing">
            {list.map(({ pair, v }) => (
              <li key={pair}>
                <button onClick={() => onSelect(pair)}>
                  <strong>{coin(pair)}</strong>
                  <span className="swing-track" aria-hidden="true">
                    <i className={v >= 0 ? 'more' : 'less'} style={v >= 0 ? { left: '50%', width: `${(v / max) * 50}%` } : { right: '50%', width: `${(-v / max) * 50}%` }} />
                  </span>
                  <span className="num">{signedPercent(v)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="muted">Kanan berarti lebih bergejolak dari sekarang, bukan arah harga. Arah harga tidak bisa diprediksi model ini.</p>
        </>
      )}
    </section>
  )
}
