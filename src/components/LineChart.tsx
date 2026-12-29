import { type PointerEvent, useEffect, useId, useRef, useState } from 'react'

export interface Point {
  /** Milidetik. */
  time: number
  value: number
}

interface Props {
  points: Point[]
  height: number
  format(v: number): string
  formatTime(ms: number): string
  label: string
  /** Garis acuan, misalnya nilai awal. */
  base?: { value: number; label: string }
  /** Nama garis utama; wajib bila ada pembanding. */
  name?: string
  /** Garis kedua pada waktu yang sama. */
  compare?: { values: number[]; name: string }
}

export function useWidth<T extends Element>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e!.contentRect.width)))
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Grafik garis, bisa dengan satu pembanding, dan penunjuk nilai. */
export function LineChart({ points, height, format, formatTime, label, base, name, compare }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const id = useId()
  const top = 8
  const bottom = height - 22
  const values = points.map((p) => p.value).concat(base ? [base.value] : [], compare?.values ?? [])
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.001 || 1
  lo -= pad
  hi += pad
  const t0 = points[0]?.time ?? 0
  const t1 = points[points.length - 1]?.time ?? 1
  const right = width - 8
  const x = (t: number) => (t1 === t0 ? right : 2 + ((t - t0) / (t1 - t0)) * (right - 2))
  const y = (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - top)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.time).toFixed(1)} ${y(p.value).toFixed(1)}`).join('')

  const other = compare && points.map((p, i) => `${i ? 'L' : 'M'}${x(p.time).toFixed(1)} ${y(compare.values[i]!).toFixed(1)}`).join('')

  const move = (e: PointerEvent) => {
    const px = e.clientX - ref.current!.getBoundingClientRect().left
    let best = 0
    points.forEach((p, i) => {
      if (Math.abs(x(p.time) - px) < Math.abs(x(points[best]!.time) - px)) best = i
    })
    setHover(best)
  }
  const index = Math.min(hover ?? points.length - 1, points.length - 1)
  const at = hover === null ? null : points[index]
  const end = points[points.length - 1]
  return (
    <>
    {compare && (
      <ul className="legend lines">
        <li><i className="key buy" />{name} <b>{format(points[index]!.value)}</b></li>
        <li><i className="key trend" />{compare.name} <b>{format(compare.values[index]!)}</b></li>
      </ul>
    )}
    <div className="linechart" ref={ref} style={{ height }} onPointerMove={points.length ? move : undefined} onPointerLeave={() => setHover(null)}>
      {width > 0 && end && (
        <svg width={width} height={height} role="img" aria-label={`${label}. Terbaru ${format(end.value)}.`}>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--buy)" stopOpacity="0.2" />
              <stop offset="1" stopColor="var(--buy)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" x2={width} y1={bottom} y2={bottom} stroke="var(--line)" />
          {base && (
            <>
              <line x1="0" x2={width} y1={y(base.value)} y2={y(base.value)} stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray="6 4" />
              <text className="halo" x={width} textAnchor="end" y={y(base.value) + (y(base.value) < top + 18 ? 14 : -6)}>{base.label}</text>
            </>
          )}
          {points.length > 1 && !compare && <path d={`${path}L${x(t1)} ${bottom}L${x(t0)} ${bottom}Z`} fill={`url(#${id})`} />}
          {other && <path d={other} fill="none" stroke="var(--trend)" strokeWidth="2" strokeLinejoin="round" />}
          <path d={path} fill="none" stroke="var(--buy)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {at && <line x1={x(at.time)} x2={x(at.time)} y1={top} y2={bottom} stroke="var(--ink-3)" />}
          <circle cx={x((at ?? end).time)} cy={y((at ?? end).value)} r="4.5" fill="var(--buy)" stroke="var(--panel)" strokeWidth="2" />
          <text x="0" y={height - 5}>{formatTime(t0)}</text>
          {points.length > 1 && <text x={width} y={height - 5} textAnchor="end">{formatTime(t1)}</text>}
        </svg>
      )}
      {at && (
        <div className="tip" style={{ left: Math.min(Math.max(x(at.time), 70), width - 70), top: 0 }}>
          <strong>{format(at.value)}</strong>
          {compare && <span>{compare.name} {format(compare.values[index]!)}</span>}
          {formatTime(at.time)}
        </div>
      )}
    </div>
    </>
  )
}
