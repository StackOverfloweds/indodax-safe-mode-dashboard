import { coin, dateTime } from '../lib/format'
import type { BotEvent } from '../lib/source'

const KIND: Record<BotEvent['kind'], string> = { scan: 'Menilai', order: 'Order', buy: 'Beli', sell: 'Jual', info: 'Info', warn: 'Perhatian' }

const words = (m: string) =>
  m
    .replace(/^candle baru dinilai: wait$/, 'Candle baru dinilai: tunggu')
    .replace(/^candle baru dinilai: buy$/, 'Candle baru dinilai: beli')
    .replace(/^candle baru dinilai: sell$/, 'Candle baru dinilai: di bawah batas jual')
    .replace('trend_exit', 'tren berakhir')
    .replace('stop_loss', 'stop loss')
    .replace('take_profit', 'take profit')
    .replace(/^./, (c) => c.toUpperCase())

/** Penilaian rutin pada saat yang sama digabung supaya kejadian penting tidak tenggelam. */
export function groupEvents(events: BotEvent[]): { event: BotEvent; pairs: string[] }[] {
  const out: { event: BotEvent; pairs: string[] }[] = []
  for (const event of events) {
    const last = out[out.length - 1]
    if (last && event.kind === 'scan' && last.event.kind === 'scan' && last.event.message === event.message && Math.abs(Date.parse(last.event.time) - Date.parse(event.time)) < 300_000) {
      last.pairs.push(event.pair)
    } else out.push({ event, pairs: event.pair ? [event.pair] : [] })
  }
  return out
}

export function Activity({ events, outdated }: { events: BotEvent[]; outdated: boolean }) {
  return (
    <section className="panel activity">
      <h2>Aktivitas bot</h2>
      {events.length === 0 && <p className="muted">{outdated ? 'Perbarui bot untuk melihat aktivitasnya.' : 'Belum ada aktivitas sejak bot dijalankan.'}</p>}
      <ol className="feed" tabIndex={0} aria-label="Daftar aktivitas">
        {groupEvents(events).map(({ event: e, pairs }, i) => (
          <li key={`${e.time}${e.pair}${i}`}>
            <span className={`tag ${e.kind}`}>{KIND[e.kind]}</span>
            <span>
              {pairs.length > 0 && <strong>{pairs.length > 4 ? `${pairs.length} koin` : pairs.map(coin).join(', ')}</strong>} {words(e.message)}
              <time dateTime={e.time}>{dateTime(Date.parse(e.time))}</time>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
