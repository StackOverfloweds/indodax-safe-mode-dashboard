import { useEffect, useRef, useState } from 'react'
import { rupiah } from '../lib/format'
import { blocked, type BotMode, modeName, MODES } from '../lib/mode'
import type { Account, ModeInfo, Source, Status } from '../lib/source'

/** Mode yang sedang dipakai; ditekan untuk menggantinya. */
export function ModeSwitch({ source, status }: { source: Source; status: Status }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className={`badge mode ${status.mode}`} aria-haspopup="dialog" aria-label={`Mode ${modeName(status.mode)}, ganti mode`} onClick={() => setOpen(true)}>
        {modeName(status.mode)}
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && <ModeDialog source={source} status={status} onClose={() => setOpen(false)} />}
    </>
  )
}

function ModeDialog({ source, status, onClose }: { source: Source; status: Status; onClose(): void }) {
  const box = useRef<HTMLDialogElement>(null)
  const [info, setInfo] = useState<ModeInfo | null>(null)
  const [account, setAccount] = useState<Account | null>(null)
  const [to, setTo] = useState<BotMode>(status.mode)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [target, setTarget] = useState<BotMode | null>(null)

  useEffect(() => {
    box.current?.showModal()
    let alive = true
    let timer = 0
    const read = async () => {
      try {
        const v = await source.mode()
        if (alive) setInfo(v)
      } catch (e) {
        // API berhenti sebentar saat berganti mode, jadi hanya kegagalan pertama yang ditampilkan.
        if (alive) setInfo((old) => { if (!old) setError(e instanceof Error ? e.message : 'Gagal membaca mode.'); return old })
      }
      if (alive) timer = window.setTimeout(read, 2000)
    }
    void read()
    source.account().then((a) => alive && setAccount(a), () => undefined)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [source])

  const done = target !== null && info !== null && !info.next && info.mode === target
  const failed = target !== null && info !== null && !info.next && info.mode !== target && info.error !== ''
  const waiting = target !== null && !done && !failed
  const why = info ? blocked(info, to, typed) : null
  const idr = account?.assets.find((a) => a.asset === 'idr')
  const open = status.pairs.filter((p) => p.position).length

  const change = async () => {
    setBusy(true)
    setError('')
    try {
      setInfo(await source.changeMode(to, typed.trim().toUpperCase()))
      setTarget(to)
      setTyped('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengganti mode.')
    }
    setBusy(false)
  }
  return (
    <dialog ref={box} className="mode-dialog" aria-labelledby="mode-title" onClose={onClose} onClick={(e) => e.target === box.current && box.current.close()}>
      <div>
        <h2 id="mode-title">Mode bot</h2>
        {waiting ? (
          <p role="status">Berganti ke {modeName(target)}. Bot menyelesaikan pemeriksaan yang sedang berjalan dulu, biasanya kurang dari semenit.</p>
        ) : done ? (
          <p role="status">Bot sekarang memakai mode <b>{modeName(target)}</b>.</p>
        ) : (
          <>
            <fieldset disabled={busy || !info}>
              <legend className="sr">Pilih mode</legend>
              {MODES.map((m) => (
                <label key={m.id} className={`mode-option ${m.id}`}>
                  <input type="radio" name="mode" value={m.id} checked={to === m.id} onChange={() => { setTo(m.id); setError('') }} />
                  <span>
                    <strong>{m.name}</strong>
                    {info?.mode === m.id && <em>dipakai sekarang</em>}
                    <small>{m.text}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            {info && to === 'live' && info.mode !== 'live' && (
              <div className="mode-risk">
                <p><b>Uang Anda bisa berkurang.</b> Strategi ini pernah rugi dalam pengujian.</p>
                <ul>
                  <li>Bot bisa memakai {idr ? <>seluruh rupiah di akun, sekarang <b>{rupiah(idr.free + idr.held)}</b></> : 'seluruh rupiah di akun'}. Jatah per koin bisa dibatasi dengan MODAL_IDR di .env.</li>
                  <li>Stop loss hanya dijaga selama bot menyala dan tersambung ke internet.</li>
                  <li>Mode ini tetap dipakai setelah bot dinyalakan ulang.</li>
                </ul>
                {!info.live_block && (
                  <label>
                    <span>Ketik <b>{info.phrase}</b> untuk melanjutkan</span>
                    <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
                  </label>
                )}
              </div>
            )}
            {info && to !== info.mode && info.mode === 'paper' && to === 'live' && open > 0 && <p className="muted">{open} posisi simulasi dibekukan dan dilanjutkan saat kembali ke simulasi.</p>}
            {info && to === 'live' && info.mode !== 'live' && info.live_block && <p className="alert warn">{info.live_block}</p>}
            {(error || failed || (info?.error && !target)) && <p className="error" role="alert">{error || info?.error}</p>}
          </>
        )}
        <div className="row">
          {!waiting && !done && (
            <button className={`button ${to === 'live' ? 'danger' : 'primary'}`} disabled={busy || !info || why !== null} onClick={change}>
              {busy ? 'Memeriksa' : to === 'live' ? 'Pakai uang sungguhan' : `Pakai mode ${modeName(to)}`}
            </button>
          )}
          <button className="button" onClick={() => box.current?.close()}>{done || waiting ? 'Tutup' : 'Batal'}</button>
        </div>
      </div>
    </dialog>
  )
}
