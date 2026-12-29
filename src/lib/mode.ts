import type { ModeInfo, Status } from './source'

export type BotMode = Status['mode']

export const MODES: { id: BotMode; name: string; text: string }[] = [
  { id: 'watch', name: 'Pantau', text: 'Menilai pasar dan memberi saran, tanpa membeli apa pun.' },
  { id: 'paper', name: 'Simulasi', text: 'Membeli dan menjual dengan uang virtual pada harga asli.' },
  { id: 'live', name: 'Uang sungguhan', text: 'Memasang order asli di akun Indodax Anda.' },
]

export const modeName = (m: string) => MODES.find((x) => x.id === m)?.name ?? m

/** Alasan tombol ganti belum bisa ditekan; null bila bisa. */
export function blocked(info: ModeInfo, to: BotMode, typed: string): string | null {
  if (info.next) return `Sedang berganti ke ${modeName(info.next)}`
  if (to === info.mode) return 'Mode ini sedang dipakai'
  if (to !== 'live') return null
  if (info.live_block) return info.live_block
  return typed.trim().toUpperCase() === info.phrase ? null : `Ketik ${info.phrase} untuk melanjutkan`
}
