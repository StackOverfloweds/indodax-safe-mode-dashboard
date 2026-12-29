import { useState } from 'react'
import { StateMark } from './StateMark'
import { coin, percent, rupiah, rupiahShort } from '../lib/format'
import { headline, pick } from '../lib/scan'
import type { Coin, Source } from '../lib/source'
import { useScan } from '../lib/useBot'

const PAGE = 10

/** Hasil pemindaian seluruh pasar rupiah. */
export function Opportunities({ source }: { source: Source }) {
  const s = useScan(source)
  const [all, setAll] = useState(false)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)
  if (!s || s.mode === 'off') return null
  const list = pick(s.coins, all, query)
  const eligible = s.coins.filter((c) => c.eligible).length
  const show = (v: boolean) => { setAll(v); setLimit(PAGE) }
  return (
    <section className="panel recommend">
      <div className="panel-head">
        <h2>Peluang di semua koin</h2>
        <p className="muted">{source.demo ? 'Data contoh' : s.scanned < s.total ? `Memindai ${s.scanned} dari ${s.total} koin` : `${s.total} koin diperiksa setiap candle tutup`}</p>
      </div>
      <p className="verdict">{headline(s)}</p>
      <div className="scan-tools">
        <div className="tabs" role="group" aria-label="Koin yang ditampilkan">
          <button aria-pressed={!all} onClick={() => show(false)}>Layak dibeli ({eligible})</button>
          <button aria-pressed={all} onClick={() => show(true)}>Semua ({s.coins.length})</button>
        </div>
        <input type="search" placeholder="Cari koin" aria-label="Cari koin" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE) }} />
      </div>
      {list.length === 0 ? (
        <p className="muted">{query ? 'Koin itu tidak ada, atau belum selesai dipindai.' : 'Belum ada koin yang lolos saringan.'}</p>
      ) : (
        <table className="advice scan">
          <thead>
            <tr><th>Koin</th><th>Keadaan</th><th>Penjelasan</th><th className="num">Harga</th><th className="num">Transaksi per hari</th><th className="num">Jarak stop loss</th></tr>
          </thead>
          <tbody>
            {list.slice(0, limit).map((c) => (
              <tr key={c.pair} className={c.eligible && c.action === 'buy' ? 'buy' : 'wait'}>
                <td><strong>{coin(c.pair)}</strong></td>
                <td>{c.eligible ? <StateMark state={c.action === 'buy' ? 'beli' : 'tunggu'} /> : <span className="muted">Dihindari</span>}</td>
                <td className="reason">{explain(c)}</td>
                <td className="num" data-label="Harga">{rupiah(c.last)}</td>
                <td className="num" data-label="Transaksi per hari">{rupiahShort(c.volume)}</td>
                <td className="num" data-label="Jarak stop loss">{c.stop_pct > 0 ? percent(c.stop_pct) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {list.length > limit && <button className="link" onClick={() => setLimit(limit + 25)}>Tampilkan lebih banyak ({list.length - limit} lagi)</button>}
      <p className="muted scan-note">
        {s.mode === 'trade' ? 'Bot boleh membeli koin yang layak begitu sinyal beli muncul.' : 'Bot hanya menampilkan koin ini dan tidak membelinya.'} Koin yang sepi atau terlalu bergejolak dihindari:
        dalam pengujian, membelinya dengan strategi ini hampir selalu rugi besar.
      </p>
    </section>
  )
}

function explain(c: Coin): string {
  if (!c.eligible) return c.action === 'buy' ? `Sedang naik, tetapi dihindari: ${c.reason.charAt(0).toLowerCase()}${c.reason.slice(1)}` : c.reason
  if (c.action === 'buy') return 'Harga menembus tertinggi 30 hari dan tren naik'
  return c.gap > 0 ? `Perlu naik ${percent(c.gap)} ke batas beli` : 'Di atas batas beli, menunggu candle tutup'
}
