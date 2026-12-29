import { useState } from 'react'
import { EMBEDDED } from '../lib/embed'
import { duration } from '../lib/format'
import type { Mode, Theme } from '../lib/storage'
import type { Source } from '../lib/source'
import { type BotData, useNow } from '../lib/useBot'
import { ModeSwitch } from './ModeSwitch'

const THEMES: [Theme, string][] = [
  ['dark', 'Gelap'],
  ['blue', 'Biru tua'],
  ['light', 'Terang'],
]

interface Props {
  mode: Mode
  onMode(m: Mode): void
  canMonitor: boolean
  theme: Theme
  onTheme(t: Theme): void
  bot: BotData
  source: Source | null
  demo: boolean
}

export function Header({ mode, onMode, canMonitor, theme, onTheme, bot, source, demo }: Props) {
  return (
    <header className="top">
      <div className="brand">
        <svg viewBox="0 0 32 20" width="32" height="20" aria-hidden="true">
          <path d="M2 2v16" stroke="var(--sell)" strokeWidth="3" />
          <path d="M30 2v16" stroke="var(--buy)" strokeWidth="3" />
          <path d="M2 10h28" stroke="var(--ink-3)" strokeWidth="2" />
          <circle cx="19" cy="10" r="4.5" fill="var(--ink)" />
        </svg>
        <strong>Safe Mode</strong>
      </div>
      {!EMBEDDED && <nav className="segmented" aria-label="Tampilan">
        <button aria-current={mode === 'setup' ? 'page' : undefined} onClick={() => onMode('setup')}>
          Setup
        </button>
        <button aria-current={mode === 'monitoring' ? 'page' : undefined} disabled={!canMonitor} onClick={() => onMode('monitoring')}>
          Monitoring
        </button>
      </nav>}
      <Heartbeat bot={bot} source={source} demo={demo} />
      <div className="top-end">
        {mode === 'monitoring' && bot.status && bot.status.mode !== 'watch' && <PauseButton bot={bot} paused={bot.status.paused} />}
        <div className="themes" role="group" aria-label="Tema">
          {THEMES.map(([id, label]) => (
            <button key={id} data-swatch={id} aria-pressed={theme === id} aria-label={`Tema ${label}`} title={label} onClick={() => onTheme(id)} />
          ))}
        </div>
      </div>
    </header>
  )
}

function Heartbeat({ bot, source, demo }: { bot: BotData; source: Source | null; demo: boolean }) {
  const now = useNow()
  const { status, lastOk } = bot
  if (!source || !status || lastOk === null) return <div className="beat" />
  if (demo) return <div className="beat"><span className="badge demo">Data contoh</span><ModeSwitch source={source} status={status} /></div>
  const late = now - lastOk > 10_000
  return (
    <div className="beat">
      <ModeSwitch source={source} status={status} />
      <span className="beat-text">
        {/* key memulai ulang denyut pada setiap jawaban bot */}
        <i key={lastOk} className={late ? 'dot late' : 'dot'} />
        {late ? `Terputus ${duration(now - lastOk)}` : 'Tersambung'}
      </span>
    </div>
  )
}

function PauseButton({ bot, paused }: { bot: BotData; paused: boolean }) {
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const act = async () => {
    setBusy(true)
    setError('')
    try {
      await bot.setPaused(!paused)
      setAsk(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah.')
    }
    setBusy(false)
  }
  return (
    <div className="pause">
      <button className="button" aria-expanded={ask} onClick={() => setAsk(!ask)}>
        {paused ? 'Lanjutkan beli' : 'Jeda beli'}
      </button>
      {ask && (
        <div className="popover" role="dialog" aria-label={paused ? 'Lanjutkan pembelian' : 'Jeda pembelian'}>
          <p>
            {paused
              ? 'Bot akan kembali membeli saat ada sinyal beli baru.'
              : 'Bot berhenti membeli dan membatalkan order beli yang belum terisi. Posisi yang ada tetap dijaga stop loss.'}
          </p>
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button className="button primary" disabled={busy} onClick={act}>
              {paused ? 'Lanjutkan beli' : 'Jeda beli'}
            </button>
            <button className="button" onClick={() => setAsk(false)}>
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
