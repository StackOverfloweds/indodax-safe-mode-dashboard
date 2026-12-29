import { STATE_LABEL, type State } from '../lib/strategy'

const SHAPE: Record<State, string> = {
  baca: 'M8 3a5 5 0 1 0 5 5',
  tunggu: 'M5.5 4v8M10.5 4v8',
  beli: 'M8 13V3M3.5 7.5 8 3l4.5 4.5',
  tahan: 'M3 8h10M3 4.5h10M3 11.5h10',
  jual: 'M8 3v10M3.5 8.5 8 13l4.5-4.5',
}

/** Keadaan koin; bentuk ikonnya berbeda agar tidak bergantung pada warna. */
export function StateMark({ state }: { state: State }) {
  return (
    <span className={`state ${state}`}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d={SHAPE[state]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {STATE_LABEL[state]}
    </span>
  )
}
