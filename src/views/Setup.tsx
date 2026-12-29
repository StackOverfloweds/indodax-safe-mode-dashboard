import { type FormEvent, type ReactNode, useState } from 'react'
import { coin, rupiah } from '../lib/format'
import { cleanUrl, httpSource, isExposed, type PairStatus, SourceError } from '../lib/source'
import { modeName } from '../lib/mode'
import type { Connection } from '../lib/storage'
import type { BotData } from '../lib/useBot'

interface Props {
  connection: Connection | null
  demo: boolean
  bot: BotData
  onConnect(c: Connection): void
  onDisconnect(): void
  onDemo(): void
  onStart(): void
}

/** Tahap baca satu koin: harga, lalu candle dan sinyal. */
export const readiness = (p: PairStatus) => ({ price: p.last > 0, signal: p.signal.ready })

export function Setup({ connection, demo, bot, onConnect, onDisconnect, onDemo, onStart }: Props) {
  const { status } = bot
  const pairs = status?.pairs ?? []
  const ready = pairs.filter((p) => readiness(p).price && readiness(p).signal).length
  const done = pairs.length > 0 && ready === pairs.length
  const linked = demo || connection !== null
  return (
    <main className="setup">
      <div className="setup-intro">
        <h1>{!linked ? 'Hubungkan ke bot Anda' : !status ? 'Menghubungi bot' : done ? 'Bot siap dipantau' : 'Bot sedang membaca data'}</h1>
        <p>
          {!linked
            ? 'Dashboard ini membaca langsung dari bot di komputer Anda. Tidak ada data yang dikirim ke tempat lain.'
            : done
              ? 'Harga dan candle semua koin sudah terbaca. Bot menilai setiap koin saat candle tutup.'
              : 'Bot mengumpulkan harga dan 200 hari candle untuk setiap koin sebelum mengambil keputusan.'}
        </p>
      </div>

      <ol className="steps">
        <Step n={1} title="Sambungan" state={status ? 'done' : 'now'}>
          {demo ? (
            <p>
              Memakai data contoh, bukan harga sungguhan. <button className="link" onClick={onDisconnect}>Hubungkan bot</button>
            </p>
          ) : status && connection ? (
            <p>
              Tersambung ke <b>{connection.url}</b> dalam mode {modeName(status.mode).toLowerCase()}.{' '}
              <button className="link" onClick={onDisconnect}>Putuskan</button>
            </p>
          ) : (
            <ConnectForm connection={connection} error={bot.error} onConnect={onConnect} onDemo={onDemo} />
          )}
        </Step>

        <Step n={2} title="Membaca data" state={!status ? 'later' : done ? 'done' : 'now'}>
          {status && (
            <>
              <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={pairs.length} aria-valuenow={ready} aria-label="Koin yang siap">
                <i style={{ width: `${(ready / Math.max(1, pairs.length)) * 100}%` }} />
              </div>
              <p>{ready} dari {pairs.length} koin siap</p>
              <ul className="readings">
                {pairs.map((p) => (
                  <Reading key={p.pair} p={p} />
                ))}
              </ul>
            </>
          )}
        </Step>

        <Step n={3} title="Monitoring" state={done ? 'now' : 'later'}>
          {status && (
            <>
              <ul className="summary">
                <li>{status.mode === 'watch' ? 'Mode pantau: bot tidak membeli' : status.paused ? 'Pembelian sedang dijeda' : 'Bot boleh membeli saat ada sinyal'}</li>
                <li>{pairs.filter((p) => p.position).length} posisi terbuka, ekuitas {rupiah(status.equity)}</li>
                <li>{pairs.some((p) => p.advice) ? 'Prediksi deep learning aktif' : 'Prediksi deep learning tidak aktif; bot tetap bekerja tanpanya'}</li>
              </ul>
              <button className="button primary" onClick={onStart}>{done ? 'Mulai monitoring' : 'Mulai sebelum semua siap'}</button>
            </>
          )}
        </Step>
      </ol>
    </main>
  )
}

function Step({ n, title, state, children }: { n: number; title: string; state: 'done' | 'now' | 'later'; children: ReactNode }) {
  return (
    <li className={`step ${state}`} aria-current={state === 'now' ? 'step' : undefined}>
      <span className="step-n" aria-hidden="true">
        {state === 'done' ? (
          <svg viewBox="0 0 16 16" width="16" height="16">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        ) : (
          n
        )}
      </span>
      <div>
        <h2>{title}{state === 'done' && <span className="sr"> selesai</span>}</h2>
        {children}
      </div>
    </li>
  )
}

function Reading({ p }: { p: PairStatus }) {
  const r = readiness(p)
  const n = Number(r.price) + Number(r.signal)
  const text = p.error || (n === 2 ? rupiah(p.last) : r.price ? 'Mengumpulkan candle' : 'Menunggu harga')
  return (
    <li className={p.error ? 'fail' : n === 2 ? 'ok' : ''}>
      <strong>{coin(p.pair)}</strong>
      <span className="pips" aria-hidden="true">
        <i className={r.price ? 'on' : ''} />
        <i className={r.signal ? 'on' : ''} />
      </span>
      <small>{text}</small>
    </li>
  )
}

function ConnectForm({ connection, error, onConnect, onDemo }: { connection: Connection | null; error: SourceError | null; onConnect(c: Connection): void; onDemo(): void }) {
  const [url, setUrl] = useState(connection?.url ?? 'http://127.0.0.1:8080')
  const [token, setToken] = useState('')
  const [remember, setRemember] = useState(connection?.remember ?? false)
  const [busy, setBusy] = useState(false)
  const [own, setOwn] = useState<SourceError | string | null>(null)
  const problem = own ?? error
  const clean = cleanUrl(url)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const secret = token.trim() || connection?.token
    if (!clean) return setOwn('Alamat tidak dikenali. Contoh: http://127.0.0.1:8080')
    if (!secret) return setOwn('Isi token dari perintah make token.')
    setBusy(true)
    setOwn(null)
    try {
      await httpSource(clean, secret).status()
      onConnect({ url: clean, token: secret, remember })
    } catch (x) {
      setOwn(x instanceof SourceError ? x : 'Gagal menghubungi bot.')
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <label>
        Alamat bot
        <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoComplete="off" spellCheck={false} />
      </label>
      {clean && isExposed(clean) && <p className="error">Alamat ini tidak terenkripsi. Token bisa terbaca orang lain di jaringan; pakai https.</p>}
      <label>
        Token
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" placeholder={connection ? 'Memakai token tersimpan' : ''} />
        <small>Jalankan <code>make token</code> di folder bot untuk melihatnya.</small>
      </label>
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Ingat di perangkat ini
      </label>
      {problem && (
        <div className="error" role="alert">
          <p>{typeof problem === 'string' ? problem : problem.message}</p>
          {problem instanceof SourceError && problem.problem === 'network' && (
            <ul>
              <li>Pastikan bot berjalan: <code>make status</code></li>
              <li>API hanya aktif bila bot punya token: jalankan <code>make token</code>, lalu muat ulang bot</li>
              <li>Buka dashboard lewat <code>{'http://localhost:5173'}</code>, alamat yang diizinkan bot</li>
            </ul>
          )}
        </div>
      )}
      <div className="row">
        <button className="button primary" disabled={busy}>{busy ? 'Menghubungi' : 'Hubungkan'}</button>
        <button type="button" className="button" onClick={onDemo}>Lihat data contoh</button>
      </div>
    </form>
  )
}
