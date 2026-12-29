import { StateMark } from './StateMark'
import { coin, rupiah } from '../lib/format'
import { headline, sizeWarning, sortSuggestions, STATE_OF } from '../lib/recommend'
import type { Source, Suggestion } from '../lib/source'
import { useRecommendation } from '../lib/useBot'

/** Saran untuk uang sungguhan selama bot masih simulasi. Tidak ada tombol order: bot tidak mengirim apa pun. */
export function Recommend({ source, onSelect }: { source: Source; onSelect(pair: string): void }) {
  const r = useRecommendation(source)
  if (!r || r.state === 'live' || r.items.length === 0) return null
  const warning = sizeWarning(r)
  return (
    <section className="panel recommend">
      <div className="panel-head">
        <h2>Rekomendasi untuk saldo Anda</h2>
        <p className="muted">{source.demo ? 'Data contoh' : `Dihitung dari rupiah di akun: ${rupiah(r.capital)}`}</p>
      </div>
      <p className="verdict">{headline(r)}</p>
      {warning && <p className="alert warn">{warning}</p>}
      <table className="advice">
        <thead>
          <tr><th>Koin</th><th>Saran</th><th>Alasan</th><th className="num">Nilai</th><th className="num">Batas jual</th><th className="num">Rugi bila kena</th></tr>
        </thead>
        <tbody>
          {sortSuggestions(r.items).map((s) => (
            <tr key={s.pair} className={s.action}>
              <td><button className="link" onClick={() => onSelect(s.pair)}><strong>{coin(s.pair)}</strong></button></td>
              <td><StateMark state={STATE_OF[s.action]} /></td>
              <td className="reason">{s.reason}</td>
              <td className="num" data-label={s.action === 'wait' ? 'Perkiraan nilai' : 'Nilai'}>{value(s, r.fits < r.items.length)}</td>
              <td className="num" data-label="Batas jual">{s.stop > 0 ? rupiah(s.stop) : '-'}</td>
              <td className="num" data-label="Rugi bila kena">{s.loss > 0 ? rupiah(s.loss) : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Nilai pada koin yang masih tunggu adalah perkiraan bila sinyal beli muncul sekarang. Bot masih simulasi, jadi tidak ada order sungguhan yang dikirim.
        Saran ini mengikuti aturan strategi yang belum terbukti untung; keputusan tetap di tangan Anda.
      </p>
    </section>
  )
}

function value(s: Suggestion, tight: boolean): string {
  if (s.action === 'hold') return `Punya ${rupiah(s.owned)}`
  if (s.action === 'sell') return `Jual ${rupiah(s.amount)}`
  if (s.amount > 0) return rupiah(s.amount)
  return tight && !s.reason.startsWith('Data harga') ? 'Terlalu kecil' : '-'
}
