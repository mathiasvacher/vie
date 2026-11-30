/** Mini-courbe pour la liste des comptes */
export default function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return <span className="spark-empty" />
  const W = 70
  const H = 24
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const r = hi - lo || 1
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * W).toFixed(1)},${(H - 2 - ((v - lo) / r) * (H - 4)).toFixed(1)}`).join(' ')
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
