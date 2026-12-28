import { useState } from 'react'
import { summarize } from '../lib/capital'
import { clock, dateTime, qty, rupiah } from '../lib/format'
import type { Source } from '../lib/source'
import { useAccount } from '../lib/useBot'

/** Saldo akun sungguhan. Saat bot live, panel modal sudah menampilkannya. */
export function Account({ source }: { source: Source }) {
  const a = useAccount(source)
  const [all, setAll] = useState(false)
  if (!a || a.state === 'live') return null
  const { total, idr, held, coins, small, unknown } = summarize(a.assets)
  const at = Date.parse(a.updated_at)
  const known = at > 0
  return (
    <section className="panel account">
      <div className="panel-head">
        <h2>Saldo Indodax Anda</h2>
        <p className="muted">
          {source.demo ? 'Data contoh' : known ? `Uang sungguhan, dibaca ${Date.now() - at > 12 * 3600_000 ? dateTime(at) : `pukul ${clock(at)}`}` : ''}
        </p>
      </div>
      {a.state === 'off' && (
        <p>
          Isi <code>API_KEY</code> dan <code>API_SECRET</code> di <code>.env</code> bot, lalu jalankan <code>make restart</code>. Cukup key dengan izin melihat info.
        </p>
      )}
      {a.state === 'loading' && <p className="muted">Membaca saldo dari Indodax.</p>}
      {a.state === 'error' && (
        <p className="error account-error" role="status">
          Saldo gagal dibaca: {a.error.replace(/\.+$/, '')}. {known ? 'Angka di bawah adalah bacaan terakhir.' : 'Periksa API key dan izinnya di Indodax. Bot simulasi tetap berjalan.'}
        </p>
      )}
      {known && (
        <>
          <dl className="balances">
            <div><dt>Perkiraan total</dt><dd>{rupiah(total)}</dd></div>
            <div><dt>Rupiah bebas</dt><dd>{rupiah(idr)}</dd></div>
            {held > 0 && <div><dt>Rupiah tertahan order</dt><dd>{rupiah(held)}</dd></div>}
          </dl>
          {coins.length === 0 && small.length === 0 && unknown.length === 0 && <p className="muted">Tidak ada koin di akun.</p>}
          <ul className="assets">
            {[...coins, ...(all ? [...small, ...unknown] : [])].map((c) => (
              <li key={c.asset}>
                <strong>{c.asset.toUpperCase()}</strong>
                <span>{c.price > 0 ? rupiah(c.value) : 'Harga tidak diketahui'}</span>
                <small>
                  {qty(c.free + c.held)}
                  {c.held > 0 && `, ${qty(c.held)} tertahan order`}
                </small>
              </li>
            ))}
          </ul>
          {small.length + unknown.length > 0 && (
            <button className="link" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Sembunyikan' : 'Tampilkan'} {small.length + unknown.length} koin bernilai kecil atau tanpa harga
            </button>
          )}
          {!source.demo && <p className="muted outside">Bot masih simulasi dan tidak memakai uang ini.</p>}
        </>
      )}
    </section>
  )
}
