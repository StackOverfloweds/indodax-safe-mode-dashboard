import { EMBEDDED } from '../lib/embed'
import { useState } from 'react'
import { Account } from '../components/Account'
import { AgentPanel } from '../components/AgentPanel'
import { Activity } from '../components/Activity'
import { CoinDetail } from '../components/CoinDetail'
import { Capital } from '../components/Capital'
import { DecisionMap, sortPairs } from '../components/DecisionMap'
import { LineChart } from '../components/LineChart'
import { LiveLog } from '../components/LiveLog'
import { Opportunities } from '../components/Opportunities'
import { Outlook } from '../components/Outlook'
import { Planner } from '../components/Planner'
import { Ranking } from '../components/Ranking'
import { Recommend } from '../components/Recommend'
import { Trades } from '../components/Trades'
import { clock, coin, dateTime, duration, percent, rupiah, rupiahShort, signedPercent, signedRupiah } from '../lib/format'
import { byAgent } from '../lib/agent'
import type { PairStatus, Source, Status } from '../lib/source'
import type { Theme } from '../lib/storage'
import { buyLevel, gap, nextDecision, stateOf } from '../lib/strategy'
import { type BotData, useNow } from '../lib/useBot'

interface Props {
  source: Source
  bot: BotData
  theme: Theme
  onSetup(): void
}

export function Monitoring({ source, bot, theme, onSetup }: Props) {
  const [picked, setPicked] = useState('')
  const { status } = bot
  if (!status)
    return (
      <main className="waiting">
        <h1>{bot.error ? bot.error.message : 'Menghubungi bot'}</h1>
        {bot.error && <button className="button primary" onClick={onSetup}>{EMBEDDED ? 'Muat ulang' : 'Periksa sambungan'}</button>}
      </main>
    )
  const p = status.pairs.find((x) => x.pair === picked) ?? sortPairs(status.pairs)[0]
  // Koin yang dipilih otomatis dikunci agar grafik tidak berpindah saat urutannya berubah.
  if (p && !picked) setPicked(p.pair)
  const select = (pair: string) => {
    setPicked(pair)
    if (window.matchMedia('(max-width: 1099px)').matches) document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <main className="monitor">
      <Alerts bot={bot} status={status} onSetup={onSetup} />
      <section className="lead">
        <div>
          <h1>{headline(status.pairs)}</h1>
          <Countdown status={status} />
        </div>
        <Equity bot={bot} status={status} />
      </section>
      <Account source={source} />
      <Planner source={source} onSelect={select} />
      <Recommend source={source} onSelect={select} />
      <AgentPanel source={source} status={status} onSelect={select} />
      <Ranking source={source} onSelect={select} />
      <Opportunities source={source} />
      <Capital status={status} demo={source.demo} onSelect={select} />
      <div className="col">
        <DecisionMap pairs={status.pairs} selected={p?.pair ?? ''} onSelect={select} />
        <Activity events={bot.events} outdated={bot.outdated} />
        <Outlook pairs={status.pairs} onSelect={select} />
      </div>
      <div className="col">
        <div id="detail">{p && <CoinDetail source={source} status={status} p={p} trades={bot.trades?.trades ?? []} theme={theme} />}</div>
        <LiveLog source={source} status={status} pair={p?.pair ?? ''} />
        <Trades list={bot.trades} />
      </div>
    </main>
  )
}

const names = (ps: PairStatus[]) => {
  const n = ps.map((p) => coin(p.pair))
  return n.length > 3 ? `${n.length} koin` : new Intl.ListFormat('id-ID').format(n)
}

export function headline(pairs: PairStatus[]): string {
  const by = (s: string) => pairs.filter((p) => stateOf(p) === s)
  const [sell, buy, hold, wait] = [by('jual'), by('beli'), by('tahan'), by('tunggu')]
  const parts: string[] = []
  if (sell.length) parts.push(`Menjual ${names(sell)}.`)
  if (buy.length) parts.push(`Sinyal beli di ${names(buy)}.`)
  if (hold.length) parts.push(`Menahan ${names(hold)}.`)
  if (parts.length) return parts.join(' ')
  if (!wait.length) return 'Bot sedang membaca data pasar.'
  if (wait.every(byAgent)) {
    const best = wait.reduce((a, b) => (a.decision!.edge >= b.decision!.edge ? a : b))
    return `Menunggu. Agen belum melihat keuntungan yang cukup; ${coin(best.pair)} paling mendekati.`
  }
  const near = wait.reduce((a, b) => (gap(a, buyLevel(a)) <= gap(b, buyLevel(b)) ? a : b))
  const g = gap(near, buyLevel(near))
  return g <= 0 ? `Menunggu candle ${coin(near.pair)} tutup di atas batas beli.` : `Menunggu. ${coin(near.pair)} paling dekat ke batas beli, perlu naik ${percent(g)}.`
}

function Countdown({ status }: { status: Status }) {
  const now = useNow()
  const at = nextDecision(status.pairs, status.timeframe_minutes)
  if (at === null) return <p className="muted">Penilaian pertama dimulai setelah candle terkumpul.</p>
  const span = status.timeframe_minutes * 60_000
  const left = at - now
  return (
    <div className="countdown">
      <p>{left > 0 ? `Penilaian berikutnya ${duration(left)} lagi, pukul ${clock(at).slice(0, 5)}` : 'Candle baru saja tutup, bot sedang menilai'}</p>
      <i style={{ width: `${Math.min(100, Math.max(0, (1 - left / span) * 100))}%` }} />
      <p className="muted">Stop loss tetap diperiksa setiap beberapa detik.</p>
    </div>
  )
}

function Equity({ bot, status }: { bot: BotData; status: Status }) {
  const now = bot.lastOk ?? Date.now()
  const { day, equity } = status
  const change = day.date ? equity - day.start_equity : 0
  const invested = status.pairs.reduce((t, p) => t + (p.position ? p.position.qty * (p.bid || p.position.entry) : 0), 0)
  const points = bot.equity.map((e) => ({ time: e.time * 1000, value: e.equity }))
  const last = points[points.length - 1]
  if (last && equity > 0 && now > last.time) points.push({ time: now, value: equity })
  const first = points[0]
  return (
    <div className="equity">
      <div className="equity-now">
        <p>Ekuitas</p>
        <p className="hero">{rupiah(equity)}</p>
        <p>
          <span className={change > 0 ? 'gain' : change < 0 ? 'loss' : ''}>
            {signedRupiah(change)} ({signedPercent(day.start_equity > 0 ? (change / day.start_equity) * 100 : 0, 2)})
          </span>{' '}
          hari ini
        </p>
        <p className="muted">
          {rupiahShort(invested)} di koin, {rupiahShort(status.idr_free + status.idr_held)} tunai
        </p>
      </div>
      {points.length > 1 && first ? (
        <LineChart points={points} height={150} format={rupiah} formatTime={dateTime} label="Riwayat ekuitas" base={{ value: first.value, label: `Awal ${rupiahShort(first.value)}` }} />
      ) : (
        <p className="muted equity-empty">{bot.outdated ? 'Perbarui bot untuk melihat riwayat ekuitas.' : 'Grafik ekuitas mulai terisi setiap 5 menit.'}</p>
      )}
    </div>
  )
}

function Alerts({ bot, status, onSetup }: { bot: BotData; status: Status; onSetup(): void }) {
  const now = useNow(5000)
  const list: [string, string][] = []
  const stale = bot.lastOk !== null && now - bot.lastOk > 10_000
  if (bot.error?.problem === 'token') list.push(['bad', 'Token ditolak bot. Angka di bawah tidak lagi diperbarui.'])
  else if (stale) list.push(['bad', `Sambungan ke bot terputus. Angka di bawah dari ${clock(bot.lastOk!)}.`])
  const blocked = status.pairs.find((p) => p.error.includes('memblokir IP'))
  const failing = status.pairs.filter((p) => p.error)
  const open = status.pairs.some((p) => p.position)
  if (blocked) list.push(['bad', `${blocked.error}.${open ? ' Stop loss tidak terpantau selama itu.' : ''}`])
  else if (failing.length) list.push(['warn', `Data ${names(failing)} gagal dibaca. Bot mencoba lagi sendiri.`])
  if (status.halted) list.push(['warn', 'Batas rugi harian tercapai. Bot tidak membeli lagi sampai besok; posisi tetap dijaga.'])
  if (status.mode === 'watch') list.push(['info', 'Mode pantau: bot menilai pasar tetapi tidak membeli.'])
  else if (status.paused) list.push(['warn', 'Pembelian dijeda. Posisi yang ada tetap dijaga stop loss.'])
  if (bot.outdated) list.push(['warn', 'Versi bot ini belum mengirim riwayat. Perbarui dari repo bot untuk grafik lengkap.'])
  return (
    <div className="alerts" aria-live="polite">
      {list.map(([kind, text]) => (
        <p key={text} className={`alert ${kind}`}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M8 2 15 14H1zM8 6.5v3.5M8 12v.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <span>{text}</span>
          {kind === 'bad' && !blocked && <button className="link" onClick={onSetup}>{EMBEDDED ? 'Muat ulang' : 'Periksa sambungan'}</button>}
        </p>
      ))}
    </div>
  )
}
