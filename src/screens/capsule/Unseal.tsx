import { animate, motion, useAnimationFrame, useMotionValue, useTransform } from 'motion/react'
import { useRef, useState } from 'react'
import { Envelope } from '../../components/art/Envelope'
import { SealHalf, WaxSeal } from '../../components/art/Seal'
import { IconButton, RevealText, easeOut } from '../../components/ui'
import { haptic } from '../../lib/native'
import { setUnsealProgress, sfx } from '../../lib/music'

const ENV_W = 300

export function Unseal({ year, name, count, onOpen, onClose }: { year: number; name: string; count: number; onOpen: () => void; onClose: () => void }) {
  const progress = useMotionValue(0)
  const [broken, setBroken] = useState(false)
  const holding = useRef<ReturnType<typeof animate> | null>(null)
  const lastTick = useRef(0)
  const shakeX = useMotionValue(0)
  const shakeR = useMotionValue(0)
  const dash = useTransform(progress, (p) => 264 * (1 - p))
  const glow = useTransform(progress, [0, 1], [0.15, 0.85])
  const sealScale = useTransform(progress, [0, 1], [1, 1.12])

  useAnimationFrame((t) => {
    const p = progress.get()
    setUnsealProgress(broken ? 1 : p)
    if (broken || p <= 0) {
      shakeX.set(0)
      shakeR.set(0)
      return
    }
    shakeX.set(Math.sin(t * 0.09) * p * 3.5)
    shakeR.set(Math.sin(t * 0.07 + 1) * p * 1.6)
    if (t - lastTick.current > 260 - p * 180) {
      lastTick.current = t
      haptic.tick()
    }
  })

  const press = () => {
    if (broken) return
    holding.current?.stop()
    holding.current = animate(progress, 1, {
      duration: 1.5 * (1 - progress.get()),
      ease: 'easeIn',
      onComplete: () => {
        setBroken(true)
        haptic.thud()
        sfx('crack')
        sfx('bloom')
        setTimeout(() => haptic.success(), 450)
        setTimeout(onOpen, 1750)
      },
    })
  }
  const release = () => {
    if (broken) return
    holding.current?.stop()
    holding.current = animate(progress, 0, { duration: 0.45, ease: easeOut })
  }

  const sealSize = 84
  const envH = (ENV_W * 2) / 3

  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-6" exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <div className="safe-top absolute right-3 top-0 z-10">
        <IconButton icon="close" label="Close" onClick={onClose} className="bg-white/10 text-[#f4ead9]" />
      </div>
      <motion.div style={{ opacity: glow }} className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(240,180,90,.35),transparent_62%)]" />

      <motion.div animate={{ opacity: broken ? 0 : 1, y: broken ? -20 : 0 }} transition={{ duration: 0.5 }} className="text-center text-[#f4ead9]">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="t-label text-[#f4ead9]/50">
          1 January {year + 1}
        </motion.div>
        <RevealText text={`Your ${year} is here.`} as="h1" className="t-display mt-3 block text-[52px] leading-[0.95]" delay={0.35} />
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="t-serif mt-3 text-[18px] italic text-[#f4ead9]/60">
          {count === 1 ? 'One letter, sealed and waiting.' : `${count} letters, sealed one by one. All of them, at once.`}
        </motion.p>
      </motion.div>

      <motion.div
        className="relative mt-12"
        initial={{ y: 120, opacity: 0, rotate: 6 }}
        animate={{ y: 0, opacity: 1, rotate: -2 }}
        transition={{ type: 'spring', stiffness: 90, damping: 15, delay: 0.5 }}
      >
        <motion.div animate={broken ? { y: 40, scale: 0.92 } : { y: [0, -8, 0] }} transition={broken ? { duration: 0.8, ease: easeOut } : { repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}>
          <motion.div style={{ x: shakeX, rotate: shakeR }} className="relative">
            {/* the letter rising out */}
            {broken && (
              <motion.div
                className="paper-cream absolute left-1/2 rounded-[4px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.6)]"
                style={{ width: ENV_W * 0.82, height: envH * 0.9, x: '-50%', top: envH * 0.06 }}
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: [-0, -150, -90], opacity: 1, scale: [1, 1, 5] }}
                transition={{ duration: 1.9, times: [0, 0.45, 1], ease: [0.6, 0, 0.3, 1], delay: 0.35 }}
              >
                <div className="t-hand pt-5 text-center text-[26px] text-[#3b3128]">Dear {name || 'you'},</div>
              </motion.div>
            )}
            <Envelope width={ENV_W} hideSeal broken={broken} seal="gold" stampColor="#2f7a7a" stampGlyph="spark" postmark={`01 JAN ${String(year + 1).slice(2)}`} label={`the year ${year}`} tone="cream" />
            {/* the seal you hold */}
            <div className="absolute" style={{ left: ENV_W / 2 - sealSize / 2, top: (envH * 108) / 200 - sealSize / 2 }}>
              {!broken ? (
                <motion.button
                  aria-label="Press and hold to break the seal"
                  onPointerDown={press}
                  onPointerUp={release}
                  onPointerLeave={release}
                  onPointerCancel={release}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ scale: sealScale, touchAction: 'none' }}
                  className="relative block select-none"
                >
                  <svg width={sealSize + 26} height={sealSize + 26} viewBox="0 0 100 100" className="absolute -left-[13px] -top-[13px] -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,240,210,.18)" strokeWidth="2" />
                    <motion.circle cx="50" cy="50" r="42" fill="none" stroke="#f3d68b" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="264" style={{ strokeDashoffset: dash }} />
                  </svg>
                  <WaxSeal seal="gold" size={sealSize} glyph={String(year).slice(2)} />
                </motion.button>
              ) : (
                <div className="relative" style={{ width: sealSize, height: sealSize }}>
                  <motion.div className="absolute inset-0" animate={{ x: -90, y: 140, rotate: -70, opacity: 0 }} transition={{ duration: 1.2, ease: [0.3, 0, 0.7, 1] }}>
                    <SealHalf seal="gold" size={sealSize} side="left" />
                  </motion.div>
                  <motion.div className="absolute inset-0" animate={{ x: 90, y: 160, rotate: 60, opacity: 0 }} transition={{ duration: 1.2, ease: [0.3, 0, 0.7, 1] }}>
                    <SealHalf seal="gold" size={sealSize} side="right" />
                  </motion.div>
                  {Array.from({ length: 12 }, (_, i) => {
                    const a = (i / 12) * Math.PI * 2
                    return (
                      <motion.span
                        key={i}
                        className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-[#f3d68b]"
                        initial={{ x: 0, y: 0, opacity: 1 }}
                        animate={{ x: Math.cos(a) * 110, y: Math.sin(a) * 90, opacity: 0, scale: 0.4 }}
                        transition={{ duration: 0.9, ease: easeOut }}
                      />
                    )
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.p
        animate={{ opacity: broken ? 0 : [0.45, 1, 0.45] }}
        transition={broken ? { duration: 0.3 } : { repeat: Infinity, duration: 2.6 }}
        className="t-serif mt-12 text-[17px] italic text-[#f4ead9]"
      >
        Press and hold the seal
      </motion.p>
    </motion.div>
  )
}
