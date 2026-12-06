import { useId } from 'react'
import { sealById } from '../../lib/catalog'
import type { SealId } from '../../lib/db'

/** Irregular wax blob outline — deterministic so every seal of a kind matches. */
function blobPath(cx: number, cy: number, r: number, seed = 1): string {
  const n = 60
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const wob =
      Math.sin(a * 3 + seed) * 0.035 + Math.sin(a * 7 + seed * 2.3) * 0.025 + Math.sin(a * 13 + seed * 0.7) * 0.012 + (Math.sin(a * 5 + seed) > 0.92 ? 0.06 : 0)
    const rr = r * (1 + wob)
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p1 = pts[(i + 1) % n]
    const p2 = pts[(i + 2) % n]
    const mx = (p1[0] + p2[0]) / 2
    const my = (p1[1] + p2[1]) / 2
    d += `Q${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`
  }
  return d + 'Z'
}

const BLOB = blobPath(60, 60, 50, 1.7)

/** 8-point "day star" — the Dear Year emblem pressed into every seal. */
const EMBLEM =
  'M60 36l4.2 13.6L76 44l-5.4 11.8L84 60l-13.4 4.2L76 76l-11.8-5.4L60 84l-4.2-13.4L44 76l5.4-11.8L36 60l13.6-4.2L44 44l11.8 5.6z'

export function WaxSeal({
  seal = 'vermilion',
  size = 64,
  className,
  glyph,
}: {
  seal?: SealId
  size?: number
  className?: string
  /** optional initial instead of the emblem */
  glyph?: string
}) {
  const s = sealById(seal)
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id={`g${id}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={s.light} />
          <stop offset="55%" stopColor={s.base} />
          <stop offset="100%" stopColor={s.dark} />
        </radialGradient>
        <radialGradient id={`i${id}`} cx="60%" cy="65%" r="70%">
          <stop offset="0%" stopColor={s.light} stopOpacity="0.55" />
          <stop offset="70%" stopColor={s.base} stopOpacity="0" />
        </radialGradient>
        <filter id={`sh${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#2a0f05" floodOpacity="0.35" />
        </filter>
      </defs>
      <path d={BLOB} fill={`url(#g${id})`} filter={`url(#sh${id})`} />
      {/* pressed well */}
      <circle cx="60" cy="61" r="33" fill="none" stroke={s.light} strokeOpacity="0.55" strokeWidth="2.2" />
      <circle cx="60" cy="59.5" r="33" fill={s.base} stroke={s.dark} strokeOpacity="0.8" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="33" fill={`url(#i${id})`} />
      {/* ring of tiny dots, like a signet */}
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2
        return <circle key={i} cx={60 + 27.5 * Math.cos(a)} cy={60 + 27.5 * Math.sin(a)} r="1.05" fill={s.dark} opacity="0.7" />
      })}
      {glyph ? (
        <>
          <text x="60" y="73" textAnchor="middle" fontFamily="Instrument Serif, serif" fontStyle="italic" fontSize="38" fill={s.light} opacity="0.6">
            {glyph}
          </text>
          <text x="60" y="71.8" textAnchor="middle" fontFamily="Instrument Serif, serif" fontStyle="italic" fontSize="38" fill={s.dark}>
            {glyph}
          </text>
        </>
      ) : (
        <>
          <path d={EMBLEM} fill={s.light} opacity="0.55" transform="translate(0 1.2)" />
          <path d={EMBLEM} fill={s.dark} opacity="0.9" />
          <circle cx="60" cy="60" r="4" fill={s.base} />
        </>
      )}
      {/* specular */}
      <path d="M30 40c5-9 13-15 23-17" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** Half of a broken seal, for the unsealing moment. */
const CRACK = '48% 0, 53% 18%, 45% 32%, 55% 45%, 43% 58%, 52% 72%, 46% 85%, 50% 100%'

export function SealHalf({ seal = 'vermilion', size = 64, side }: { seal?: SealId; size?: number; side: 'left' | 'right' }) {
  const clip = side === 'left' ? `polygon(-20% -20%, ${CRACK}, -20% 120%)` : `polygon(120% -20%, ${CRACK}, 120% 120%)`
  return (
    <div style={{ width: size, height: size, clipPath: clip }}>
      <WaxSeal seal={seal} size={size} />
    </div>
  )
}
