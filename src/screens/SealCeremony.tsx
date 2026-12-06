import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { useUI } from '../lib/store'
import { useMemory } from '../lib/data'
import type { Memory } from '../lib/db'
import { WaxSeal } from '../components/art/Seal'
import { Button, easeOut } from '../components/ui'
import { haptic } from '../lib/native'
import { useBack } from '../lib/back'
import { sfx, useScene } from '../lib/music'
import { countdown, fmtLong, unsealAt } from '../lib/time'

export function SealCeremony() {
  const id = useUI((s) => s.sealing)
  const set = useUI((s) => s.setSealing)
  const m = useMemory(id)
  return <AnimatePresence>{id && m && <Ceremony key={id} m={m} onDone={() => set(null)} />}</AnimatePresence>
}

const W = 300
const H = 200
const CARD_W = 236
const HALF = 140

/* timeline (seconds) */
const T = { card: 0.1, env: 0.35, fold: 1.0, slide: 1.65, flap: 2.25, seal: 2.75, text: 3.35 }

function Ceremony({ m, onDone }: { m: Memory; onDone: () => void }) {
  const [stage, setStage] = useState(0)
  const openComposer = useUI((s) => s.openComposer)
  const c = countdown(unsealAt(m.year))
  useBack(true, onDone)
  // keep the writing music flowing from the composer into the ceremony
  useScene('write')

  useEffect(() => {
    const steps = [T.fold, T.slide, T.flap, T.seal, T.seal + 0.24, T.text]
    const timers = steps.map((t, i) =>
      setTimeout(() => {
        setStage(i + 1)
        if (i === 0) (haptic.tick(), sfx('fold'))
        if (i === 2) (haptic.tap(), sfx('flap'))
        if (i === 4) (haptic.thud(), sfx('seal'))
        if (i === 5) haptic.success()
      }, t * 1000),
    )
    return () => timers.forEach(clearTimeout)
  }, [])

  const folded = stage >= 1
  const inside = stage >= 2
  const closed = stage >= 3
  const stamped = stage >= 4
  const impact = stage >= 5
  const done = stage >= 6

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-paper"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      {/* warm glow */}
      <motion.div
        className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, color-mix(in oklab, var(--seal) 18%, transparent), transparent 65%)' }}
        animate={{ scale: impact ? [1, 1.25, 1.1] : 1, opacity: impact ? 1 : 0.5 }}
        transition={{ duration: 1.2, ease: easeOut }}
      />

      <div className="relative flex h-full w-full max-w-[460px] flex-col items-center justify-center">
        {/* stage */}
        <motion.div
          className="relative"
          style={{ width: W, height: H, perspective: 900 }}
          initial={{ y: 80 }}
          animate={done ? { y: -40, rotate: -3, scale: 0.92 } : impact ? { y: [80, 86, 80], scale: [1, 0.985, 1] } : { y: 80 }}
          transition={done ? { type: 'spring', stiffness: 120, damping: 16 } : { duration: 0.35 }}
        >
          {/* envelope back + open flap */}
          <motion.div
            className="absolute inset-0"
            initial={{ y: 420 }}
            animate={{ y: 0 }}
            transition={{ delay: T.env, type: 'spring', stiffness: 140, damping: 20 }}
          >
            <div className="absolute inset-0 rounded-[10px]" style={{ background: '#e6d8bf', boxShadow: '0 30px 60px -30px rgba(60,35,10,.5)' }} />
            {!closed && (
              <div
                className="absolute left-0"
                style={{ top: -118, width: W, height: 120, background: 'linear-gradient(#efe3cd, #e9dcc4)', clipPath: 'polygon(0 100%, 50% 0, 100% 100%)' }}
              />
            )}
          </motion.div>

          {/* the letter, folding */}
          <motion.div
            className="absolute"
            style={{ left: (W - CARD_W) / 2, width: CARD_W, transformStyle: 'preserve-3d' }}
            initial={{ y: -330, opacity: 0, scale: 0.9 }}
            animate={{
              y: inside ? 34 : folded ? -200 : -230,
              opacity: 1,
              scale: inside ? 0.95 : 1,
            }}
            transition={{
              y: inside ? { duration: 0.6, ease: [0.55, 0, 0.3, 1] } : { duration: 0.7, ease: easeOut, delay: folded ? 0 : T.card },
              opacity: { duration: 0.5, delay: T.card },
              scale: { duration: 0.6 },
            }}
          >
            <div style={{ perspective: 700, transformStyle: 'preserve-3d' }}>
              <Half m={m} part="top" />
              <motion.div
                style={{ transformOrigin: 'top center', transformStyle: 'preserve-3d', position: 'relative' }}
                animate={{ rotateX: folded ? 180 : 0 }}
                transition={{ duration: 0.65, ease: [0.65, 0, 0.35, 1] }}
              >
                <div style={{ backfaceVisibility: 'hidden' }}>
                  <Half m={m} part="bottom" />
                </div>
                <div
                  className={`paper-${m.paper} absolute inset-0`}
                  style={{ transform: 'rotateX(180deg)', backfaceVisibility: 'hidden', filter: 'brightness(.96)', borderRadius: '0 0 4px 4px' }}
                />
              </motion.div>
            </div>
          </motion.div>

          {/* front pocket */}
          <motion.div
            className="absolute inset-0"
            initial={{ y: 420 }}
            animate={{ y: 0 }}
            transition={{ delay: T.env, type: 'spring', stiffness: 140, damping: 20 }}
          >
            <svg width={W} height={H} viewBox="0 0 300 200" className="absolute inset-0" aria-hidden>
              <path d="M0 10Q0 0 10 0L150 104L290 0Q300 0 300 10V190Q300 200 290 200H10Q0 200 0 190Z" fill="#f5eddd" />
              <path d="M2 197L150 102L298 197" fill="#ede2ce" stroke="rgba(80,55,30,.16)" strokeLinejoin="round" />
              <path d="M2 4L136 104M298 4L164 104" stroke="rgba(80,55,30,.16)" fill="none" />
            </svg>
            <div className="t-hand absolute bottom-4 left-0 right-0 text-center text-[22px] text-[#5a4838]">{fmtLong(m.date)}</div>
          </motion.div>

          {/* closing flap */}
          {closed && (
            <motion.div
              className="absolute left-0 top-0"
              style={{ width: W, height: 120, transformOrigin: 'top center', transformStyle: 'preserve-3d' }}
              initial={{ rotateX: 180 }}
              animate={{ rotateX: 0 }}
              transition={{ duration: 0.5, ease: [0.5, 0, 0.2, 1] }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(180deg, #faf4e8, #f1e7d4)',
                  clipPath: 'polygon(0 0, 100% 0, 54% 96%, 50% 100%, 46% 96%)',
                  filter: 'drop-shadow(0 3px 3px rgba(60,35,10,.2))',
                }}
              />
            </motion.div>
          )}

          {/* wax */}
          <AnimatePresence>
            {stamped && (
              <motion.div
                className="absolute"
                style={{ left: W / 2 - 38, top: 112 - 38 }}
                initial={{ scale: 2.8, y: -120, opacity: 0, rotate: -30 }}
                animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 520, damping: 22, mass: 1.1 }}
              >
                <WaxSeal seal={m.seal} size={76} />
              </motion.div>
            )}
          </AnimatePresence>
          {impact && (
            <>
              <motion.div
                className="absolute rounded-full border-2 border-seal"
                style={{ left: W / 2 - 40, top: 112 - 40, width: 80, height: 80 }}
                initial={{ scale: 0.8, opacity: 0.8 }}
                animate={{ scale: 2.6, opacity: 0 }}
                transition={{ duration: 0.9, ease: easeOut }}
              />
              {Array.from({ length: 9 }, (_, i) => {
                const a = (i / 9) * Math.PI * 2 + 0.3
                return (
                  <motion.span
                    key={i}
                    className="absolute rounded-full bg-seal"
                    style={{ left: W / 2 - 3, top: 112 - 3, width: 6 - (i % 3), height: 6 - (i % 3) }}
                    initial={{ x: 0, y: 0, opacity: 1 }}
                    animate={{ x: Math.cos(a) * (52 + (i % 3) * 14), y: Math.sin(a) * (40 + (i % 2) * 18), opacity: 0 }}
                    transition={{ duration: 0.7, ease: easeOut }}
                  />
                )
              })}
            </>
          )}
        </motion.div>

        {/* words */}
        <div className="absolute inset-x-0 text-center" style={{ top: 'calc(50% + 80px)' }}>
          <AnimatePresence>
            {done && (
              <motion.div initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.12 } } }}>
                <Line>
                  <h2 className="t-display text-[76px] leading-none">Sealed.</h2>
                </Line>
                <Line>
                  <p className="t-serif mt-2 text-[19px] italic text-ink-2">
                    It opens on 1 January {m.year + 1} — in {c.days} {c.days === 1 ? 'day' : 'days'}.
                  </p>
                </Line>
                <Line>
                  <div className="mt-7 flex justify-center gap-3">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        onDone()
                        setTimeout(() => openComposer(), 350)
                      }}
                    >
                      Write another
                    </Button>
                    <Button onClick={onDone}>Done</Button>
                  </div>
                </Line>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

function Line({ children }: { children: ReactNode }) {
  return (
    <motion.div
      variants={{ h: { opacity: 0, y: 14, filter: 'blur(6px)' }, s: { opacity: 1, y: 0, filter: 'blur(0px)' } }}
      transition={{ duration: 0.7, ease: easeOut }}
    >
      {children}
    </motion.div>
  )
}

function Half({ m, part }: { m: Memory; part: 'top' | 'bottom' }) {
  return (
    <div
      className={`paper-${m.paper} relative overflow-hidden`}
      style={{
        height: HALF,
        color: 'var(--page-ink)',
        borderRadius: part === 'top' ? '4px 4px 0 0' : '0 0 4px 4px',
        boxShadow: part === 'top' ? 'inset 0 -1px 0 rgba(0,0,0,.06)' : '0 10px 24px -14px rgba(50,30,10,.4)',
      }}
    >
      <div className="absolute inset-x-0 px-5 pt-4" style={{ top: part === 'top' ? 0 : -HALF }}>
        <div className="t-label" style={{ color: 'var(--page-ink-2)' }}>
          Dear {m.year},
        </div>
        <div className="t-display mt-1.5 line-clamp-2 text-[30px] leading-[0.95]">{m.title || 'A small thing'}</div>
        <p className="t-serif mt-2.5 line-clamp-[8] text-[12.5px] leading-[1.5]" style={{ color: 'var(--page-ink-2)' }}>
          {m.body || m.transcript || '— a moment without words —'}
        </p>
      </div>
    </div>
  )
}
