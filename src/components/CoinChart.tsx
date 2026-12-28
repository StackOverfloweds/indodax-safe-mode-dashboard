import {
  CandlestickSeries, ColorType, createChart, createSeriesMarkers, CrosshairMode, type IChartApi, type IPriceLine, type ISeriesApi, type ISeriesMarkersPluginApi,
  LineSeries, LineStyle, type Time, type UTCTimestamp,
} from 'lightweight-charts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { dateTime, rupiah, rupiahShort } from '../lib/format'
import type { Candle, PairStatus, Trade } from '../lib/source'
import type { Theme } from '../lib/storage'
import { levels } from '../lib/strategy'

const RANGES = [
  ['10 hari', 60],
  ['30 hari', 180],
  ['90 hari', 540],
  ['Semua', Infinity],
] as const

interface Parts {
  chart: IChartApi
  candles: ISeriesApi<'Candlestick'>
  breakout: ISeriesApi<'Line'>
  exit: ISeriesApi<'Line'>
  trend: ISeriesApi<'Line'>
  marks: ISeriesMarkersPluginApi<Time>
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
// Grafik memakai UTC; geser ke waktu setempat agar sama dengan jam di bagian lain.
const local = (s: number) => (s - new Date(s * 1000).getTimezoneOffset() * 60) as UTCTimestamp

export function CoinChart({ p, candles, trades, theme }: { p: PairStatus; candles: Candle[]; trades: Trade[]; theme: Theme }) {
  const box = useRef<HTMLDivElement>(null)
  const parts = useRef<Parts | null>(null)
  const [range, setRange] = useState(180)
  const [hover, setHover] = useState<number | null>(null)
  const lv = useMemo(() => levels(candles), [candles])

  useEffect(() => {
    const chart = createChart(box.current!, {
      autoSize: true,
      crosshair: { mode: CrosshairMode.Normal },
      localization: { priceFormatter: rupiahShort, locale: 'id-ID' },
      handleScroll: { vertTouchDrag: false },
      timeScale: { timeVisible: true, rightOffset: 4 },
    })
    const line = () => chart.addSeries(LineSeries, { lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
    const breakout = line()
    const exit = line()
    const trend = line()
    const series = chart.addSeries(CandlestickSeries, { priceLineVisible: false, lastValueVisible: false })
    parts.current = { chart, breakout, exit, trend, candles: series, marks: createSeriesMarkers(series, []) }
    chart.subscribeCrosshairMove((e) => setHover(e.time === undefined || e.logical === undefined ? null : e.logical))
    return () => {
      parts.current = null
      chart.remove()
    }
  }, [])

  useEffect(() => {
    const c = parts.current!
    const [ink, soft, grid, panel] = [css('--ink'), css('--ink-2'), css('--line'), css('--panel')]
    c.chart.applyOptions({
      layout: { background: { type: ColorType.Solid, color: panel }, textColor: soft, fontFamily: css('--font'), fontSize: 12 },
      grid: { vertLines: { visible: false }, horzLines: { color: grid } },
      rightPriceScale: { borderColor: grid },
      timeScale: { borderColor: grid },
    })
    // Candle dibuat netral supaya garis keputusan yang menonjol: naik kosong, turun terisi.
    c.candles.applyOptions({ upColor: panel, downColor: css('--ink-3'), borderUpColor: ink, borderDownColor: css('--ink-3'), wickUpColor: ink, wickDownColor: css('--ink-3') })
    c.breakout.applyOptions({ color: css('--buy') })
    c.exit.applyOptions({ color: css('--sell') })
    c.trend.applyOptions({ color: css('--trend') })
  }, [theme])

  useEffect(() => {
    const c = parts.current!
    c.candles.setData(candles.map((k) => ({ time: local(k.time), open: k.open, high: k.high, low: k.low, close: k.close })))
    const put = (s: ISeriesApi<'Line'>, vs: (number | null)[]) =>
      s.setData(vs.map((v, i) => (v === null ? { time: local(candles[i]!.time) } : { time: local(candles[i]!.time), value: v })))
    put(c.breakout, lv.breakout)
    put(c.exit, lv.exit)
    put(c.trend, lv.trend)
  }, [candles, lv])

  useEffect(() => {
    if (candles.length) parts.current!.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, candles.length - range), to: candles.length + 3 })
  }, [candles, range])

  useEffect(() => {
    const first = candles[0]?.time
    if (first === undefined) return
    const step = (candles[1]?.time ?? first + 14400) - first
    // Penanda ditempel pada candle yang memuat waktunya.
    const snap = (iso: string) => local(first + Math.floor((Date.parse(iso) / 1000 - first) / step) * step)
    const seen = (iso: string) => Date.parse(iso) / 1000 >= first
    const buy = (iso: string) => ({ time: snap(iso), position: 'belowBar' as const, shape: 'arrowUp' as const, color: css('--buy'), text: 'Beli' })
    const list = trades.flatMap((t) => [
      ...(seen(t.opened_at) ? [buy(t.opened_at)] : []),
      ...(seen(t.closed_at) ? [{ time: snap(t.closed_at), position: 'aboveBar' as const, shape: 'arrowDown' as const, color: css('--sell'), text: 'Jual' }] : []),
    ])
    if (p.position && seen(p.position.opened_at)) list.push(buy(p.position.opened_at))
    parts.current!.marks.setMarkers(list.sort((a, b) => Number(a.time) - Number(b.time)))
  }, [candles, trades, p.position?.opened_at, theme])

  useEffect(() => {
    const s = parts.current!.candles
    const lines: IPriceLine[] = []
    const add = (price: number, title: string, color: string, style = LineStyle.Dashed) => {
      if (price > 0) lines.push(s.createPriceLine({ price, title, color, lineWidth: 1, lineStyle: style, axisLabelVisible: true }))
    }
    add(p.last, 'Sekarang', css('--ink-2'), LineStyle.Solid)
    if (p.position) {
      add(p.position.entry, 'Harga beli', css('--ink-3'))
      add(p.position.stop_loss, 'Stop loss', css('--bad'))
      add(p.position.take_profit, 'Take profit', css('--good'))
    }
    return () => {
      if (parts.current) lines.forEach((l) => s.removePriceLine(l))
    }
  }, [p.last, p.position?.entry, p.position?.stop_loss, p.position?.take_profit, theme])

  const i = hover !== null && candles[hover] ? hover : candles.length - 1
  const k = candles[i]
  return (
    <div className="coinchart">
      <div className="chart-tools">
        <ul className="legend">
          <Key kind="buy" name="Tertinggi 30 hari" value={lv.breakout[i]} />
          <Key kind="trend" name="Rata-rata 200 hari" value={lv.trend[i]} />
          <Key kind="sell" name="Terendah 10 hari" value={lv.exit[i]} />
        </ul>
        <div className="segmented small" role="group" aria-label="Rentang grafik">
          {RANGES.map(([name, n]) => (
            <button key={name} aria-pressed={range === n} onClick={() => setRange(n)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-box" ref={box} role="img" aria-label="Grafik candle 4 jam beserta batas beli dan jual" />
      <p className="readout">
        {k ? (
          <>
            {dateTime(k.time * 1000)} <span>Buka {rupiah(k.open)}</span> <span>Tertinggi {rupiah(k.high)}</span> <span>Terendah {rupiah(k.low)}</span>{' '}
            <span>Tutup {rupiah(k.close)}</span>
          </>
        ) : (
          'Menunggu candle dari bot.'
        )}
      </p>
    </div>
  )
}

function Key({ kind, name, value }: { kind: string; name: string; value: number | null | undefined }) {
  return (
    <li>
      <i className={`key ${kind}`} />
      {name}
      {value != null && <b>{rupiahShort(value)}</b>}
    </li>
  )
}
