import { LineChart } from './LineChart'
import { StateMark } from './StateMark'
import { headline, opinion, reason, verdict, votes, why } from '../lib/agent'
import { coin, percent, rupiahShort, signedPercent } from '../lib/format'
import type { PairStatus, Source, Status } from '../lib/source'
import { useAgent } from '../lib/useBot'

const day = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
const START = 1_000_000

/** Agen reinforcement learning: keputusannya, alasannya, dan rapornya dibanding strategi tren. */
export function AgentPanel({ source, status, onSelect }: { source: Source; status: Status; onSelect(pair: string): void }) {
  const a = useAgent(source)
  if (!a || a.mode === 'off') return null
  const list = status.pairs.filter((p): p is PairStatus & { decision: NonNullable<PairStatus['decision']> } => p.decision != null)
  list.sort((x, y) => y.decision.edge - x.decision.edge)
  const result = verdict(a)
  const trained = a.curve.length > 0
  return (
    <section className="panel recommend agent">
      <div className="panel-head">
        <h2>Agen yang belajar sendiri</h2>
        <p className="muted">{source.demo ? 'Data contoh' : trained ? `Sudah belajar ${a.lessons} kali, berikutnya ${day(a.next_lesson)}` : ''}</p>
      </div>
      <p className="verdict">{headline(a)}</p>
      {a.error && <p className="alert warn">{a.error}.{trained ? ' Angka di bawah dari pembacaan terakhir.' : ' Latih dan nyalakan dengan: make train-rl, lalu make restart.'}</p>}
      {list.length > 0 && (
        <table className="advice">
          <thead>
            <tr><th>Koin</th><th>Pendapat</th><th>Alasan</th><th className="num">Setuju</th></tr>
          </thead>
          <tbody>
            {list.map((p) => {
              const held = p.position != null
              const say = opinion(p.decision, held)
              return (
                <tr key={p.pair} className={say === 'tunggu' ? 'wait' : say}>
                  <td><button className="link" onClick={() => onSelect(p.pair)}><strong>{coin(p.pair)}</strong></button></td>
                  <td><StateMark state={say} /></td>
                  <td className="reason">
                    {reason(p.decision, held)}
                    <small>{why(p.decision)}</small>
                  </td>
                  <td className="num" data-label="Setuju">{votes(p.decision, held)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {trained && (
        <div className="agent-report">
          <div>
            <h3>Modal Rp1 juta sejak {day(new Date(a.curve[0]!.time * 1000).toISOString())}</h3>
            <LineChart
              points={a.curve.map((c) => ({ time: c.time * 1000, value: c.agent * START }))}
              compare={{ values: a.curve.map((c) => c.trend * START), name: 'Strategi tren' }}
              name="Agen" height={220} format={rupiahShort} formatTime={(ms) => day(new Date(ms).toISOString())} label="Nilai modal agen dan strategi tren"
            />
          </div>
          <div>
            <h3>Hasil per tahun</h3>
            <table className="score">
              <thead>
                <tr><th rowSpan={2}>Tahun</th><th colSpan={2}>Hasil</th><th colSpan={2}>Penurunan terdalam</th></tr>
                <tr><th className="num">Agen</th><th className="num">Tren</th><th className="num">Agen</th><th className="num">Tren</th></tr>
              </thead>
              <tbody>
                {a.years.map((y) => (
                  <tr key={y.year}>
                    <td>{y.year}</td>
                    <td className={`num ${y.agent.return >= 0 ? 'gain' : 'loss'}`}>{signedPercent(y.agent.return)}</td>
                    <td className={`num ${y.trend.return >= 0 ? 'gain' : 'loss'}`}>{signedPercent(y.trend.return)}</td>
                    <td className="num">{percent(y.agent.drawdown)}</td>
                    <td className="num">{percent(y.trend.drawdown)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {result && <p>{result}</p>}
            <p className="muted">{a.approved ? 'Agen lulus syarat untuk memutuskan dengan uang sungguhan.' : 'Belum lulus untuk uang sungguhan: harus untung di masing-masing dari dua tahun terakhir dan tidak kalah stabil dari strategi tren.'}</p>
          </div>
        </div>
      )}
      <p className="muted scan-note">
        Rapor ini simulasi; setiap keputusan dicatat sebelum agen mempelajari akibatnya. Stop loss, nilai beli, dan batas rugi harian tetap ditentukan bot.
      </p>
    </section>
  )
}
