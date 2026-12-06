import { useId, type ReactNode } from 'react'

/**
 * Sticker library — drawn for Dear Year in a risograph style:
 * flat colour fills knocked slightly off-register beneath an ink line.
 */

const INK = '#2b2119'
const RED = '#e0553a'
const MARI = '#f0b443'
const PINK = '#f2a7a0'
const BLUE = '#7ba3d0'
const TEAL = '#4fa3a0'
const GREEN = '#8fb26e'
const CREAM = '#fff6e2'

const L = { fill: 'none', stroke: INK, strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

/** colour layer, nudged off-register */
const Off = ({ children }: { children: ReactNode }) => <g transform="translate(2.4 2.6)">{children}</g>

function star(cx: number, cy: number, R: number, r: number, n = 5, rot = -90) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180
    const rad = i % 2 === 0 ? R : r
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`)
  }
  return `M${pts.join('L')}Z`
}

const tapeEdge =
  'M8 36L92 36L89 40L93 44L89 48L93 52L89 56L93 60L90 64L10 64L7 60L11 56L7 52L11 48L7 44L11 40Z'

type Art = { tape?: boolean; draw: (uid: string) => ReactNode }

export const STICKERS: Record<string, Art> = {
  sun: {
    draw: () => (
      <>
        <Off>
          <circle cx="50" cy="50" r="21" fill={MARI} />
        </Off>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180
          const r2 = i % 2 ? 35 : 40
          return <line key={i} x1={50 + 28 * Math.cos(a)} y1={50 + 28 * Math.sin(a)} x2={50 + r2 * Math.cos(a)} y2={50 + r2 * Math.sin(a)} {...L} />
        })}
        <circle cx="50" cy="50" r="21" {...L} />
        <path d="M38 45c1-5 5-9 10-10" stroke={CREAM} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  heart: {
    draw: () => (
      <>
        <Off>
          <path d="M50 82C30 68 16 56 17 40c1-11 9-18 18-18 7 0 12 4 15 10 3-6 9-10 16-10 10 0 17 8 17 18 0 17-15 29-33 42z" fill={RED} />
        </Off>
        <path d="M50 82C30 68 16 56 17 40c1-11 9-18 18-18 7 0 12 4 15 10 3-6 9-10 16-10 10 0 17 8 17 18 0 17-15 29-33 42z" {...L} />
        <path d="M27 39c1-5 4-8 9-9" stroke={CREAM} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  sparkle: {
    draw: () => (
      <>
        <Off>
          <path d="M46 14c3 19 9 29 30 36-21 5-27 15-30 38-4-23-10-33-31-38 21-6 28-16 31-36z" fill={MARI} />
          <path d="M80 10c1 6 3 9 9 10-6 2-8 4-9 10-1-6-3-8-9-10 6-1 8-4 9-10z" fill={PINK} />
        </Off>
        <path d="M46 14c3 19 9 29 30 36-21 5-27 15-30 38-4-23-10-33-31-38 21-6 28-16 31-36z" {...L} />
        <path d="M80 10c1 6 3 9 9 10-6 2-8 4-9 10-1-6-3-8-9-10 6-1 8-4 9-10z" {...L} />
      </>
    ),
  },
  daisy: {
    draw: () => (
      <>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="50" cy="29" rx="9.5" ry="18" transform={`rotate(${i * 45} 50 50)`} fill={CREAM} {...{ stroke: INK, strokeWidth: 2.4 }} />
        ))}
        <Off>
          <circle cx="50" cy="50" r="11" fill={MARI} />
        </Off>
        <circle cx="50" cy="50" r="11" {...L} />
        <circle cx="47" cy="47" r="1.6" fill={INK} />
        <circle cx="53" cy="52" r="1.6" fill={INK} />
      </>
    ),
  },
  coffee: {
    draw: () => (
      <>
        <Off>
          <ellipse cx="49" cy="80" rx="34" ry="8" fill={CREAM} />
          <path d="M24 44h48l-5 28c-1 6-6 9-12 9H41c-6 0-11-3-12-9z" fill={TEAL} />
        </Off>
        <ellipse cx="49" cy="80" rx="34" ry="8" {...L} />
        <path d="M24 44h48l-5 28c-1 6-6 9-12 9H41c-6 0-11-3-12-9z" {...L} />
        <path d="M70 51c9-2 15 3 13 10s-9 9-15 8" {...L} />
        <ellipse cx="48" cy="44" rx="24" ry="5" fill="#6b3f26" stroke={INK} strokeWidth="2.6" />
        <path d="M40 34c-4-5 4-8 0-14M50 34c-4-5 4-8 0-14M60 34c-4-5 4-8 0-14" {...L} strokeWidth={2} />
        <path d="M48 66s-6-3.5-6-7.5a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z" fill={CREAM} />
      </>
    ),
  },
  'tape-red': {
    tape: true,
    draw: (uid) => (
      <g transform="rotate(-7 50 50)">
        <defs>
          <pattern id={`tr${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="3.2" height="7" fill="rgba(255,255,255,0.35)" />
          </pattern>
        </defs>
        <path d={tapeEdge} fill={RED} opacity="0.78" />
        <path d={tapeEdge} fill={`url(#tr${uid})`} />
      </g>
    ),
  },
  'tape-blue': {
    tape: true,
    draw: (uid) => (
      <g transform="rotate(5 50 50)">
        <defs>
          <pattern id={`tb${uid}`} width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="4.5" cy="4.5" r="1.7" fill="rgba(255,255,255,0.7)" />
          </pattern>
        </defs>
        <path d={tapeEdge} fill={BLUE} opacity="0.8" />
        <path d={tapeEdge} fill={`url(#tb${uid})`} />
      </g>
    ),
  },
  cloud: {
    draw: () => (
      <>
        <Off>
          <path d="M26 72c-10 0-16-7-15-15 1-8 8-13 16-12 2-11 12-18 23-16 8 1 14 7 16 14 9-2 18 4 18 14 0 9-7 15-16 15z" fill="#d3e3f1" />
        </Off>
        <path d="M26 72c-10 0-16-7-15-15 1-8 8-13 16-12 2-11 12-18 23-16 8 1 14 7 16 14 9-2 18 4 18 14 0 9-7 15-16 15z" {...L} />
        <path d="M34 50c2-6 7-9 13-9" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  arrow: {
    draw: () => (
      <>
        <text x="12" y="34" fontFamily="Caveat Variable, cursive" fontSize="24" fontWeight="600" fill={RED} transform="rotate(-8 30 30)">
          this one!
        </text>
        <path d="M18 74c10-2 22-6 30-14 6-6 6-14 0-15-6 0-8 8-3 14 8 9 24 10 38 2" {...L} strokeWidth={3} />
        <path d="M74 52l11 8-12 5" {...L} strokeWidth={3} />
      </>
    ),
  },
  plane: {
    draw: () => (
      <>
        <path d="M8 80c-4-7 2-13 10-11M24 70c4-2 8-4 12-7" {...L} strokeWidth={2} strokeDasharray="1 6" />
        <path d="M12 50L90 20L44 58Z" fill={CREAM} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M44 58L90 20L58 80Z" fill="#cfe0ef" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M44 58L50 74L58 80" fill="#9dbbd9" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      </>
    ),
  },
  ticket: {
    draw: () => (
      <g transform="rotate(-6 50 50)">
        <Off>
          <path d="M12 30h76v14a6 6 0 0 0 0 12v14H12V56a6 6 0 0 0 0-12z" fill={MARI} />
        </Off>
        <path d="M12 30h76v14a6 6 0 0 0 0 12v14H12V56a6 6 0 0 0 0-12z" {...L} />
        <line x1="68" y1="33" x2="68" y2="67" {...L} strokeWidth={2} strokeDasharray="2 4" />
        <text x="22" y="49" fontFamily="Bricolage Grotesque Variable, sans-serif" fontWeight="700" fontSize="11" fill={INK} letterSpacing="1">
          ADMIT
        </text>
        <text x="22" y="62" fontFamily="Bricolage Grotesque Variable, sans-serif" fontWeight="700" fontSize="11" fill={INK} letterSpacing="1">
          ONE
        </text>
        <text x="72" y="54" fontFamily="Caveat Variable, cursive" fontSize="11" fill={INK}>
          №7
        </text>
      </g>
    ),
  },
  camera: {
    draw: () => (
      <>
        <Off>
          <path d="M14 36h72a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V42a6 6 0 0 1 6-6z" fill={RED} />
        </Off>
        <path d="M30 36l5-8h18l5 8" {...L} fill={CREAM} />
        <path d="M14 36h72a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V42a6 6 0 0 1 6-6z" {...L} />
        <circle cx="50" cy="58" r="16" fill={CREAM} stroke={INK} strokeWidth="2.6" />
        <circle cx="50" cy="58" r="9" fill="#2f3d55" stroke={INK} strokeWidth="2.6" />
        <circle cx="46.5" cy="54.5" r="2.4" fill="#fff" />
        <rect x="72" y="42" width="10" height="6" rx="1.5" fill={CREAM} stroke={INK} strokeWidth="2.2" />
      </>
    ),
  },
  'stamp-mountain': {
    draw: (uid) => {
      const holes: ReactNode[] = []
      for (let x = 16; x <= 84; x += 8.5) holes.push(<circle key={`t${x}`} cx={x} cy="12" r="3.3" />, <circle key={`b${x}`} cx={x} cy="88" r="3.3" />)
      for (let y = 20.5; y <= 80; y += 8.5) holes.push(<circle key={`l${y}`} cx="16" cy={y} r="3.3" />, <circle key={`r${y}`} cx="84" cy={y} r="3.3" />)
      return (
        <g transform="rotate(4 50 50)">
          <defs>
            <mask id={`sm${uid}`}>
              <rect x="0" y="0" width="100" height="100" fill="#fff" />
              <g fill="#000">{holes}</g>
            </mask>
          </defs>
          <rect x="16" y="12" width="68" height="76" fill={CREAM} mask={`url(#sm${uid})`} />
          <rect x="23" y="19" width="54" height="50" fill="#f3c48c" />
          <rect x="23" y="19" width="54" height="22" fill="#f6d7a6" />
          <circle cx="61" cy="34" r="7" fill={RED} opacity="0.9" />
          <path d="M23 69L39 44L48 56L58 40L77 69Z" fill={TEAL} />
          <path d="M39 44L34 52L39 50L43 52ZM58 40L53 48L58 46L63 48Z" fill={CREAM} />
          <rect x="23" y="19" width="54" height="50" fill="none" stroke={INK} strokeWidth="1.6" />
          <text x="23" y="81" fontFamily="Bricolage Grotesque Variable, sans-serif" fontSize="7" fontWeight="700" fill={INK} letterSpacing="1">
            DEAR YEAR
          </text>
          <text x="66" y="81" fontFamily="Caveat Variable, cursive" fontSize="10" fill={RED}>
            27c
          </text>
        </g>
      )
    },
  },
  pin: {
    draw: () => (
      <>
        <ellipse cx="50" cy="90" rx="11" ry="3" fill={INK} opacity="0.18" />
        <Off>
          <path d="M50 86C38 68 26 56 26 40a24 24 0 0 1 48 0c0 16-12 28-24 46z" fill={RED} />
        </Off>
        <path d="M50 86C38 68 26 56 26 40a24 24 0 0 1 48 0c0 16-12 28-24 46z" {...L} />
        <circle cx="50" cy="40" r="9" fill={CREAM} stroke={INK} strokeWidth="2.6" />
      </>
    ),
  },
  moon: {
    draw: () => (
      <>
        <Off>
          <path d="M62 12a36 36 0 1 0 24 54A30 30 0 0 1 62 12z" fill="#f6d98b" />
        </Off>
        <path d="M62 12a36 36 0 1 0 24 54A30 30 0 0 1 62 12z" {...L} />
        <circle cx="34" cy="44" r="4" {...L} strokeWidth={2} />
        <circle cx="44" cy="66" r="2.6" {...L} strokeWidth={2} />
        <circle cx="30" cy="62" r="1.8" fill={INK} />
        <path d={star(82, 26, 7, 2.8, 4, 0)} fill={CREAM} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
  },
  stars: {
    draw: () => (
      <>
        <Off>
          <path d={star(40, 54, 26, 11)} fill={MARI} />
          <path d={star(76, 26, 14, 6)} fill={PINK} />
          <path d={star(78, 74, 10, 4.2)} fill={CREAM} />
        </Off>
        <path d={star(40, 54, 26, 11)} {...L} />
        <path d={star(76, 26, 14, 6)} {...L} />
        <path d={star(78, 74, 10, 4.2)} {...L} />
      </>
    ),
  },
  comet: {
    draw: () => (
      <>
        <path d="M60 40C44 52 30 64 12 86" stroke={PINK} strokeWidth="12" fill="none" strokeLinecap="round" />
        <path d="M58 32C42 40 28 46 10 56" stroke={MARI} strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M66 46C58 60 52 72 44 90" stroke={BLUE} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Off>
          <path d={star(70, 30, 20, 9)} fill={MARI} />
        </Off>
        <path d={star(70, 30, 20, 9)} {...L} />
      </>
    ),
  },
  planet: {
    draw: () => (
      <g transform="rotate(-18 50 50)">
        <ellipse cx="50" cy="50" rx="42" ry="11" fill="none" stroke={INK} strokeWidth="9" />
        <ellipse cx="50" cy="50" rx="42" ry="11" fill="none" stroke={MARI} strokeWidth="5" />
        <Off>
          <circle cx="50" cy="50" r="23" fill={PINK} />
        </Off>
        <circle cx="50" cy="50" r="23" {...L} />
        <path d="M30 40c10 3 28 3 40-2M28 56c12 3 30 2 44-3" {...L} strokeWidth={2} />
        <path d="M8 50A42 11 0 0 0 92 50" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M8 50A42 11 0 0 0 92 50" fill="none" stroke={MARI} strokeWidth="5" strokeLinecap="round" />
      </g>
    ),
  },
  balloon: {
    draw: () => (
      <>
        <path d="M50 74c-6 6 6 10 0 16-3 3 1 5 0 7" {...L} strokeWidth={2} />
        <Off>
          <path d="M50 70c-15 0-24-14-24-30a24 24 0 0 1 48 0c0 16-9 30-24 30z" fill={RED} />
        </Off>
        <path d="M50 70c-15 0-24-14-24-30a24 24 0 0 1 48 0c0 16-9 30-24 30z" {...L} />
        <path d="M46 70l4 5 4-5z" fill={RED} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M35 33c1-6 5-10 10-11" stroke={CREAM} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  cake: {
    draw: () => (
      <>
        <path d="M50 10c4 5 5 8 0 11-5-3-4-6 0-11z" fill={MARI} stroke={INK} strokeWidth="2" />
        <rect x="46.5" y="23" width="7" height="20" rx="1.5" fill={BLUE} stroke={INK} strokeWidth="2.2" />
        <Off>
          <path d="M18 50h64v28a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z" fill={PINK} />
        </Off>
        <path d="M18 50h64v28a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z" {...L} />
        <path d="M18 50c0-5 9-8 32-8s32 3 32 8c0 7-5 9-8 5s-6-2-8 2-6 4-8 0-6-4-8 0-6 4-8 0-6-4-8 0-6 3-8-1-6-2-8 0z" fill={CREAM} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M28 70l3-3M44 74l4-1M60 68l2 3M70 75l3-2" {...L} stroke={RED} strokeWidth={2.4} />
      </>
    ),
  },
  popper: {
    draw: () => (
      <>
        <Off>
          <path d="M16 86L36 40L62 66Z" fill={MARI} />
        </Off>
        <path d="M27 61l13 13M22 73l8 8M32 49l18 18" stroke={RED} strokeWidth="4" />
        <path d="M16 86L36 40L62 66Z" {...L} />
        <path d="M56 30l6-8M68 40l10-4M70 22l3-10M80 52l10 2" {...L} strokeWidth={2.4} />
        <circle cx="84" cy="26" r="4" fill={BLUE} stroke={INK} strokeWidth="2" />
        <rect x="52" y="12" width="7" height="7" fill={PINK} stroke={INK} strokeWidth="2" transform="rotate(20 55 15)" />
        <path d="M86 70c-3-3 0-6 3-4" {...L} stroke={TEAL} strokeWidth={3} />
        <circle cx="64" cy="54" r="3" fill={GREEN} />
      </>
    ),
  },
  confetti: {
    draw: () => (
      <>
        {[
          [18, 22, RED, 20], [44, 14, MARI, -30], [72, 20, BLUE, 45], [86, 44, PINK, 10],
          [28, 50, TEAL, -15], [58, 42, GREEN, 60], [14, 78, MARI, 30], [44, 76, PINK, -40], [76, 74, RED, 15],
        ].map(([x, y, c, r], i) => (
          <rect key={i} x={(x as number) - 5} y={(y as number) - 2.5} width="10" height="5" rx="1" fill={c as string} stroke={INK} strokeWidth="1.6" transform={`rotate(${r} ${x} ${y})`} />
        ))}
        <circle cx="60" cy="62" r="3.4" fill={MARI} stroke={INK} strokeWidth="1.6" />
        <circle cx="34" cy="34" r="2.8" fill={BLUE} stroke={INK} strokeWidth="1.6" />
        <path d="M66 88c3-3 6 0 9-3M84 60c2 3 5 1 7 4" {...L} strokeWidth={2.2} />
      </>
    ),
  },
}

export function Sticker({ kind, size = 72, className }: { kind: string; size?: number; className?: string }) {
  const uid = useId().replace(/:/g, '')
  const art = STICKERS[kind]
  if (!art) return null
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`${art.tape ? '' : 'diecut'} ${className ?? ''}`} aria-hidden>
      {art.draw(uid)}
    </svg>
  )
}
