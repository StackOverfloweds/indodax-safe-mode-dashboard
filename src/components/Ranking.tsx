import { useState } from 'react'
import { coin, percent, signedPercent } from '../lib/format'
import { headline, rank, RANKED, reliability } from '../lib/outlook'
import type { Source } from '../lib/source'
import { useOutlook } from '../lib/useBot'

const PAGE = 10

/** Peringkat koin menurut peluang untung dan rugi, beserta rapor perkiraannya. */
export function Ranking({ source, onSelect }: { source: Source; onSelect(pair: string): void }) {
  const b = useOutlook(source)
  const [horizon, setHorizon] = useState(RANKED)
  const [all, setAll] = useState(false)
  if (!b || !b.enabled) return null
  const list = rank(b.coins, horizon)
  const report = b.horizons.find((h) => h.horizon === horizon)
  return (
    <section className="panel recommend ranking">
      <div className="panel-head">
        <h2>Peringkat peluang koin</h2>
        <p className="muted">{source.demo ? 'Data contoh' : b.lessons > 0 ? `Sudah belajar ${b.lessons} kali` : ''}</p>
      </div>
      <p className="verdict">{headline(b, horizon)}</p>
      {b.error && <p className="alert warn">{b.error}.{b.coins.length === 0 && ' Latih dan nyalakan dengan: make train-forecast, lalu make restart.'}</p>}
      {b.horizons.length > 0 && (
        <div className="scan-tools">
          <div className="tabs" role="group" aria-label="Jangka waktu">
            {b.horizons.map((h) => <button key={h.horizon} aria-pressed={h.horizon === horizon} onClick={() => setHorizon(h.horizon)}>{h.horizon}</button>)}
          </div>
          {report && <p className={report.proven ? 'muted' : 'doubt'}>{reliability(report)}</p>}
        </div>
      )}
      {list.length > 0 && (
        <>
          <ul className="legend chance-key" aria-hidden="true"><li><i className="gain-bar" />Untung</li><li><i className="flat-bar" />Datar</li><li><i className="loss-bar" />Rugi</li></ul>
          <ol className="chances">
            {list.slice(0, all ? undefined : PAGE).map(({ coin: c, chance: o }) => (
              <li key={c.pair}>
                {c.core ? <button className="link" onClick={() => onSelect(c.pair)}><strong>{coin(c.pair)}</strong></button> : <strong>{coin(c.pair)}</strong>}
                <span className="chance-bar" aria-hidden="true">
                  <i className="gain-bar" style={{ flexGrow: o.gain }} />
                  <i className="flat-bar" style={{ flexGrow: o.flat }} />
                  <i className="loss-bar" style={{ flexGrow: o.loss }} />
                </span>
                <span className="num">Untung {percent(o.gain * 100)}</span>
                <span className="num">Rugi {percent(o.loss * 100)}</span>
              </li>
            ))}
          </ol>
          {list.length > PAGE && <button className="link" onClick={() => setAll(!all)}>{all ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${list.length} koin)`}</button>}
        </>
      )}
      {b.horizons.length > 0 && (
        <details className="chance-report">
          <summary>Rapor perkiraan</summary>
          <table className="score">
            <thead>
              <tr><th>Jangka waktu</th><th className="num">Dibanding menebak</th><th className="num">Tebakan arah</th><th className="num">Perkiraan tertinggi</th><th className="num">Kenyataannya</th><th>Kesimpulan</th></tr>
            </thead>
            <tbody>
              {b.horizons.map((h) => (
                <tr key={h.horizon}>
                  <td>{h.horizon}</td>
                  <td className={`num ${h.skill > 0 ? 'gain' : 'loss'}`}>{signedPercent(h.skill)}</td>
                  <td className="num">{percent(h.direction * 100)}</td>
                  <td className="num">{percent(h.said)}</td>
                  <td className="num">{percent(h.happened)}</td>
                  <td>{reliability(h)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Tebakan arah 50% sama dengan melempar koin. Perkiraan tertinggi adalah rata-rata peluang untung pada sepersepuluh perkiraan teratas; di sebelahnya, seberapa sering benar-benar untung. Semua angka dari perkiraan yang dicatat sebelum kejadiannya.</p>
        </details>
      )}
      <p className="muted scan-note">
        Untung berarti naik lebih dari {percent(b.cost, 2)}, yaitu biaya beli dan jual. Peringkat 1 hari menentukan koin utama mana yang dibeli lebih dulu bila jatah terbatas, tetapi tidak pernah memicu pembelian.
      </p>
    </section>
  )
}
