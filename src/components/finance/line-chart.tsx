import { useEffect, useRef, useState } from 'react'
import { eur, fmtDay } from '../../utils/finance'

interface Point {
  date: string
  value: number
}

const RANGES = [
  { k: '3m', label: '3 mois', days: 92 },
  { k: '6m', label: '6 mois', days: 183 },
  { k: '1a', label: '1 an', days: 366 },
  { k: 'all', label: 'Tout', days: Infinity },
] as const

/** Courbe d'évolution (aire + ligne), avec choix de la période et valeur au toucher */
export default function LineChart({ data, color = 'var(--accent)', height = 180 }: { data: Point[]; color?: string; height?: number }) {
  const [range, setRange] = useState<(typeof RANGES)[number]['k']>('all')
  const [hover, setHover] = useState<number | null>(null)
  // Largeur réelle du conteneur : le dessin reste net et les points restent ronds
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(600)
  useEffect(() => {
    if (!box.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const days = RANGES.find((r) => r.k === range)!.days
  const cutoff = days === Infinity ? '' : new Date(Date.now() - days * 864e5).toISOString().slice(0, 10)
  const pts = data.filter((p) => p.date >= cutoff)

  if (!pts.length)
    return (
      <div ref={box}>
        <p className="muted small">Pas encore de données.</p>
      </div>
    )

  const H = height
  const pad = { t: 12, b: 22, l: 4, r: 4 }
  const t0 = new Date(pts[0].date).getTime()
  const t1 = new Date(pts[pts.length - 1].date).getTime()
  const vals = pts.map((p) => p.value)
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  const span = hi - lo || Math.max(1, Math.abs(hi) * 0.1)
  const min = lo - span * 0.15
  const max = hi + span * 0.15
  const x = (d: string) => (t1 === t0 ? W / 2 : pad.l + ((new Date(d).getTime() - t0) / (t1 - t0)) * (W - pad.l - pad.r))
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const area = `${line} L${x(pts[pts.length - 1].date).toFixed(1)},${H - pad.b} L${x(pts[0].date).toFixed(1)},${H - pad.b} Z`
  const h = hover !== null ? pts[hover] : null

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let best = 0
    pts.forEach((p, i) => {
      if (Math.abs(x(p.date) - px) < Math.abs(x(pts[best].date) - px)) best = i
    })
    setHover(best)
  }

  return (
    <div className="line-chart" ref={box}>
      <div className="seg" role="group" aria-label="Période">
        {RANGES.map((r) => (
          <button key={r.k} aria-pressed={range === r.k} onClick={() => setRange(r.k)}>
            {r.label}
          </button>
        ))}
      </div>
      <div className="chart-readout small">
        {h ? (
          <>
            <b className="num">{eur(h.value)}</b> <span className="muted">· {fmtDay(h.date)}</span>
          </>
        ) : (
          <span className="muted">Touche la courbe pour voir une valeur</span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label="Évolution dans le temps"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {pts.length > 1 && <path d={area} fill="url(#lc-fill)" />}
        {pts.length > 1 && <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />}
        {pts.map((p, i) => (
          <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={hover === i || pts.length === 1 ? 5 : 3} fill={color} />
        ))}
        {h && <line x1={x(h.date)} x2={x(h.date)} y1={pad.t} y2={H - pad.b} stroke="var(--grey-text)" strokeDasharray="3 3" />}
      </svg>
      <div className="chart-axis muted small">
        <span>{fmtDay(pts[0].date)}</span>
        {pts.length > 1 && <span>{fmtDay(pts[pts.length - 1].date)}</span>}
      </div>
    </div>
  )
}
