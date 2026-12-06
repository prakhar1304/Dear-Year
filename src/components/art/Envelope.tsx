import { useId, type ReactNode } from 'react'
import type { SealId } from '../../lib/db'
import { WaxSeal } from './Seal'
import { Icon } from './Icon'

/** perforated postage-stamp edge */
export const STAMP_MASK =
  'linear-gradient(#000 0 0) content-box, radial-gradient(circle, transparent 1.6px, #000 1.9px) -2.5px -2.5px / 5px 5px round'

/**
 * The back of an envelope: folded flaps, a postmark, a category stamp, and the wax seal.
 * 3:2 aspect. Everything scales from `width`.
 */
export function Envelope({
  width = 220,
  seal = 'vermilion',
  stampColor = '#c8432a',
  stampGlyph = 'spark',
  postmark,
  label,
  broken = false,
  hideSeal = false,
  tone = 'cream',
  children,
}: {
  width?: number
  seal?: SealId
  stampColor?: string
  stampGlyph?: string
  postmark?: string
  label?: ReactNode
  broken?: boolean
  hideSeal?: boolean
  tone?: 'cream' | 'kraft' | 'night'
  children?: ReactNode
}) {
  const id = useId().replace(/:/g, '')
  const h = (width * 2) / 3
  const toneMap = {
    cream: { body: '#f5eddd', fold: '#ece2cf', flap: '#f9f3e7', edge: 'rgba(80,55,30,0.18)' },
    kraft: { body: '#d6bc93', fold: '#cbb086', flap: '#ddc49c', edge: 'rgba(70,45,20,0.25)' },
    night: { body: '#2b2f3f', fold: '#252838', flap: '#33374a', edge: 'rgba(0,0,0,0.4)' },
  }[tone]
  const sealSize = width * 0.24
  return (
    <div className="relative" style={{ width, height: h }}>
      <svg width={width} height={h} viewBox="0 0 300 200" className="absolute inset-0" aria-hidden>
        <defs>
          <filter id={`fs${id}`} x="-10%" y="-10%" width="120%" height="140%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#3a2410" floodOpacity="0.16" />
          </filter>
          <linearGradient id={`lg${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="298" height="198" rx="9" fill={toneMap.body} stroke={toneMap.edge} strokeWidth="1" />
        {/* side + bottom folds */}
        <path d="M2 196L150 104L298 196" fill={toneMap.fold} stroke={toneMap.edge} strokeWidth="1" strokeLinejoin="round" />
        <path d="M2 4L132 106M298 4L168 106" stroke={toneMap.edge} strokeWidth="1" fill="none" />
        {/* top flap */}
        {!broken ? (
          <path d="M2 3Q150 -2 298 3L162 116Q150 124 138 116Z" fill={toneMap.flap} stroke={toneMap.edge} strokeWidth="1" filter={`url(#fs${id})`} />
        ) : (
          <path d="M2 3Q150 -2 298 3L162 80Q150 86 138 80Z" fill={toneMap.flap} stroke={toneMap.edge} strokeWidth="1" opacity="0.9" />
        )}
        <path d="M6 5Q150 1 294 5L160 108Q150 114 140 108Z" fill={`url(#lg${id})`} opacity={broken ? 0 : 1} />
        {/* postmark */}
        {postmark && (
          <g transform="translate(46 150) rotate(-10)" opacity="0.62">
            <circle r="24" fill="none" stroke="#3b3027" strokeWidth="1.6" />
            <circle r="17" fill="none" stroke="#3b3027" strokeWidth="1" />
            <text y="3.5" textAnchor="middle" fontFamily="Bricolage Grotesque Variable, sans-serif" fontWeight="700" fontSize="8.6" fill="#3b3027" letterSpacing="0.6">
              {postmark}
            </text>
            <path d="M28 -8q8 -5 16 0t16 0t16 0M28 0q8 -5 16 0t16 0t16 0M28 8q8 -5 16 0t16 0t16 0" stroke="#3b3027" strokeWidth="1.4" fill="none" />
          </g>
        )}
      </svg>
      {/* category stamp */}
      <div
        className="absolute flex items-center justify-center"
        style={{
          right: width * 0.055,
          bottom: width * 0.06,
          width: width * 0.15,
          height: width * 0.18,
          background: stampColor,
          transform: 'rotate(3deg)',
          boxShadow: '0 1px 2px rgba(40,20,0,.25)',
          WebkitMask: STAMP_MASK,
          mask: STAMP_MASK,
          padding: 3,
          outline: '1.5px solid rgba(255,250,240,.85)',
          outlineOffset: -5,
          color: '#fffaf0',
        }}
      >
        <Icon name={stampGlyph} size={width * 0.075} stroke={1.8} />
      </div>
      {label && (
        <div
          className="t-hand absolute whitespace-nowrap text-center"
          style={{
            // sits between the postmark (left) and the stamp (right)
            left: width * (postmark ? 0.25 : 0.22),
            right: width * 0.22,
            bottom: width * 0.06,
            fontSize: width * 0.085,
            color: tone === 'night' ? '#e9dcc5' : '#4a3b2e',
          }}
        >
          {label}
        </div>
      )}
      {!hideSeal && !broken && (
        <div className="absolute" style={{ left: width / 2 - sealSize / 2, top: (h * 108) / 200 - sealSize / 2 }}>
          <WaxSeal seal={seal} size={sealSize} />
        </div>
      )}
      {children}
    </div>
  )
}
