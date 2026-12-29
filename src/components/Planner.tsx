import { type FormEvent, useState } from 'react'
import { StateMark } from './StateMark'
import { coin, percent, rupiah, rupiahShort } from '../lib/format'
import { parseAmount, planHeadline, PRESETS, rows, showAmount, totals } from '../lib/plan'
import { STATE_OF } from '../lib/recommend'
import type { Source } from '../lib/source'
import { useOutlook, usePlan } from '../lib/useBot'

const PAGE = 5

/** Kalkulator: uang sejumlah ini sebaiknya dibelikan apa. Tidak pernah mengirim order. */
export function Planner({ source, onSelect }: { source: Source; onSelect(pair: string): void }) {
  const [text, setText] = useState('')
  const [amount, setAmount] = useState(0)
  const [all, setAll] = useState(false)
  const { plan, error } = usePlan(source, amount)
  const board = useOutlook(source)
  const typed = parseAmount(text)
  const ask = (n: number) => { setText(showAmount(n)); setAmount(n) }
  const submit = (e: FormEvent) => { e.preventDefault(); setAmount(typed) }
  const list = plan ? rows(plan, board) : []
  const sum = plan ? totals(plan) : null
  return (
    <section className="panel recommend planner">
      <div className="panel-head">
        <h2>Punya uang berapa?</h2>
        <p className="muted">{source.demo ? 'Data contoh' : 'Hanya hitungan, tidak ada order yang dikirim'}</p>
      </div>
      <form className="plan-form" onSubmit={submit}>
        <label className="money">
          <span aria-hidden="true">Rp</span>
          <input value={text} onChange={(e) => setText(showAmount(parseAmount(e.target.value)))} inputMode="numeric" autoComplete="off" placeholder="200.000" aria-label="Jumlah uang dalam rupiah" />
        </label>
        <button className="button primary" disabled={typed === 0}>Hitung</button>
        <div className="presets" role="group" aria-label="Pilihan cepat">
          {PRESETS.map((n) => <button key={n} type="button" className="button" aria-pressed={amount === n} onClick={() => ask(n)}>{rupiahShort(n)}</button>)}
        </div>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {plan && sum && (
        <div aria-live="polite">
          <p className="verdict">{planHeadline(plan, list)}</p>
          {plan.fits > 0 && (
            <p className="plan-sum">
              {sum.spend > 0
                ? <>Terpakai <b>{rupiah(sum.spend)}</b>, sisa tunai <b>{rupiah(sum.rest)}</b>. Bila semua stop loss kena, rugi sekitar <b>{rupiah(sum.loss)}</b>.</>
                : <>Uang ini cukup untuk <b>{plan.fits} koin</b>, paling banyak <b>{rupiah(plan.slot)}</b> per koin. Nilai di bawah berlaku bila sinyal beli muncul sekarang.</>}
            </p>
          )}
          {plan.fits > 0 && list.length > 0 && (
            <table className="advice">
              <thead>
                <tr><th>Koin</th><th>Saran</th><th>Alasan</th><th className="num">Nilai beli</th><th className="num">Untung / rugi 1 hari</th><th className="num">Rugi bila kena stop</th></tr>
              </thead>
              <tbody>
                {list.slice(0, all ? undefined : Math.max(PAGE, list.filter((x) => x.item.action === 'buy').length)).map(({ item: s, chance: c }) => (
                  <tr key={s.pair} className={s.action}>
                    <td><button className="link" onClick={() => onSelect(s.pair)}><strong>{coin(s.pair)}</strong></button></td>
                    <td><StateMark state={STATE_OF[s.action]} /></td>
                    <td className="reason">{s.reason}</td>
                    <td className="num" data-label="Nilai beli">{s.amount > 0 ? rupiah(s.amount) : '-'}</td>
                    <td className="num" data-label="Untung / rugi 1 hari">{c ? `${percent(c.gain * 100)} / ${percent(c.loss * 100)}` : '-'}</td>
                    <td className="num" data-label="Rugi bila kena stop">{s.loss > 0 ? rupiah(s.loss) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {list.length > PAGE && plan.fits > 0 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${list.length} koin)`}</button>}
          <p className="muted scan-note">
            Peluang 1 hari hanya sedikit lebih baik dari menebak, jadi dipakai untuk urutan, bukan alasan membeli. Nilai beli lebih kecil untuk koin yang lebih bergejolak.
          </p>
        </div>
      )}
    </section>
  )
}
