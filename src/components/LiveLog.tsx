import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { clock, coin } from '../lib/format'
import type { Source, Status, Step } from '../lib/source'
import { useNow, useTrace } from '../lib/useBot'

const STAGE: Record<Step['stage'], string> = {
  price: 'Harga',
  candle: 'Candle',
  order: 'Order',
  guard: 'Stop loss',
  model: 'Prediksi',
  decide: 'Putusan',
  balance: 'Saldo',
  cycle: 'Siklus',
  error: 'Gagal',
}

const FILTERS: [name: string, stages: Step['stage'][] | null][] = [
  ['Semua', null],
  ['Putusan', ['decide', 'guard', 'candle', 'model']],
  ['Order dan saldo', ['order', 'balance']],
  ['Gagal', ['error']],
]

export function filterSteps(steps: Step[], filter: number, pair: string): Step[] {
  const stages = FILTERS[filter]![1]
  return steps.filter((s) => (!stages || stages.includes(s.stage)) && (!pair || s.pair === pair))
}

export function LiveLog({ source, status, pair }: { source: Source; status: Status; pair: string }) {
  const steps = useTrace(source, status.started_at, !!status.cycle)
  const [filter, setFilter] = useState(0)
  const [only, setOnly] = useState(false)
  const [follow, setFollow] = useState(true)
  const box = useRef<HTMLOListElement>(null)
  const list = useMemo(() => filterSteps(steps, filter, only ? pair : ''), [steps, filter, only, pair])

  const toEnd = () => {
    const el = box.current
    if (el) el.scrollTop = el.scrollHeight
  }
  useLayoutEffect(() => {
    if (follow) toEnd()
  }, [list, follow])
  useEffect(() => setFollow(true), [filter, only])

  return (
    <section className="panel livelog">
      <div className="panel-head">
        <h2>Yang sedang dikerjakan bot</h2>
        <NextCycle status={status} />
      </div>
      <div className="chart-tools">
        <div className="segmented small" role="group" aria-label="Saring log">
          {FILTERS.map(([name], i) => (
            <button key={name} aria-pressed={filter === i} onClick={() => setFilter(i)}>
              {name}
            </button>
          ))}
        </div>
        {pair && (
          <label className="toggle">
            <input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />
            Hanya {coin(pair)}
          </label>
        )}
      </div>
      <div className="log-box">
        <ol
          className="log"
          ref={box}
          tabIndex={0}
          aria-label="Log langkah bot"
          onScroll={(e) => {
            const el = e.currentTarget
            setFollow(el.scrollHeight - el.scrollTop - el.clientHeight < 40)
          }}
        >
          {list.map((s) => (
            <li key={s.seq} className={`is-${s.stage}`}>
              <time dateTime={s.time}>{clock(Date.parse(s.time))}</time>
              <b>{s.pair ? coin(s.pair) : ''}</b>
              <span className="stage">{STAGE[s.stage]}</span>
              <span className={verdict(s)}>{s.message}</span>
            </li>
          ))}
          {list.length === 0 && <li className="none">{steps.length ? 'Tidak ada langkah yang cocok dalam beberapa menit terakhir.' : status.cycle ? 'Menunggu langkah pertama.' : 'Perbarui bot untuk melihat log ini.'}</li>}
        </ol>
        {!follow && (
          <button className="button primary to-end" onClick={() => { setFollow(true); toEnd() }}>
            Ke yang terbaru
          </button>
        )}
      </div>
    </section>
  )
}

/** Keputusan ditandai agar mudah ditemukan di antara langkah rutin. */
const verdict = (s: Step) => {
  const m = s.stage === 'decide' ? /^(Tahan|Beli|Jual)/.exec(s.message) : null
  return m ? `text v-${m[1]!.toLowerCase()}` : 'text'
}

function NextCycle({ status }: { status: Status }) {
  const now = useNow(500)
  const c = status.cycle
  if (!c || c.count === 0) return null
  const passed = now - Date.parse(c.finished_at)
  const left = Math.ceil((c.interval_ms - passed) / 1000)
  return (
    <p className="next">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="var(--line)" strokeWidth="3" />
        <circle cx="10" cy="10" r="8" fill="none" stroke="var(--ink)" strokeWidth="3" pathLength="100" strokeDasharray={`${Math.min(100, Math.max(0, (passed / c.interval_ms) * 100))} 100`} transform="rotate(-90 10 10)" />
      </svg>
      Siklus {c.count.toLocaleString('id-ID')}, {left > 0 ? `baca lagi ${left} detik` : left > -20 ? 'sedang membaca' : 'belum ada siklus baru'}
    </p>
  )
}
