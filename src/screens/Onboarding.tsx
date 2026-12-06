import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button, RevealText, easeOut } from '../components/ui'
import { Envelope } from '../components/art/Envelope'
import { Sticker } from '../components/art/Stickers'
import { WaxSeal } from '../components/art/Seal'
import { Icon } from '../components/art/Icon'
import { useSettings } from '../lib/store'
import { haptic } from '../lib/native'
import { now } from '../lib/time'

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const set = useSettings((s) => s.set)
  const year = now().getFullYear()

  const next = () => {
    haptic.tap()
    setStep((s) => s + 1)
  }

  return (
    <motion.div exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.5 }} className="safe-top safe-bottom relative flex min-h-dvh flex-col overflow-hidden px-6">
      <div className="flex items-center gap-1.5 pt-3">
        {[0, 1, 2].map((i) => (
          <motion.div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink/10">
            <motion.div className="h-full bg-ink" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.6, ease: easeOut }} />
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.section key="s0" className="flex flex-1 flex-col" exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
            <div className="relative mt-10 flex h-[300px] items-center justify-center">
              <motion.div
                initial={{ y: 60, rotate: -14, opacity: 0 }}
                animate={{ y: 0, rotate: -6, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.25 }}
              >
                <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}>
                  <Envelope width={270} postmark={`01 JAN ${String(year + 1).slice(2)}`} stampColor="#2f7a7a" stampGlyph="spark" label={`to ${year}`} />
                </motion.div>
              </motion.div>
              {[
                { k: 'sun', x: -120, y: -110, r: -12, d: 0.7 },
                { k: 'heart', x: 120, y: -96, r: 14, d: 0.85 },
                { k: 'daisy', x: 128, y: 92, r: 8, d: 1 },
                { k: 'tape-red', x: -112, y: 104, r: -20, d: 1.1 },
              ].map((s) => (
                <motion.div
                  key={s.k}
                  className="absolute"
                  initial={{ scale: 0, x: 0, y: 0, rotate: 0 }}
                  animate={{ scale: 1, x: s.x, y: s.y, rotate: s.r }}
                  transition={{ type: 'spring', stiffness: 220, damping: 13, delay: s.d }}
                >
                  <Sticker kind={s.k} size={s.k.startsWith('tape') ? 96 : 66} />
                </motion.div>
              ))}
            </div>
            <div className="mt-auto pb-4">
              <RevealText text="Dear Year," as="h1" className="t-display block text-[76px]" delay={0.3} />
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 0.8, ease: easeOut }}
                className="t-serif mt-3 max-w-[330px] text-[20px] leading-snug text-ink-2"
              >
                Write to your year — photos, voice, songs, little moments. <em>It writes back on January 1st.</em>
              </motion.p>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} className="mt-8">
                <Button size="lg" className="w-full" onClick={next}>
                  Begin
                </Button>
              </motion.div>
            </div>
          </motion.section>
        )}

        {step === 1 && (
          <motion.section
            key="s1"
            className="flex flex-1 flex-col"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.45, ease: easeOut }}
          >
            <h2 className="t-display mt-12 text-[52px]">
              How it <em>works</em>
            </h2>
            <div className="mt-8 space-y-7">
              {[
                { icon: 'nib', t: 'Write a letter to the day', s: 'Words, photos, a voice note, the song that was playing. Stickers if you like.' },
                { icon: 'lock', t: 'Seal it with wax', s: 'Once sealed, it stays closed. No rereading, no editing — it belongs to the year now.' },
                { icon: 'book', t: 'Open your year on Jan 1', s: 'Every letter comes back as a book, chapter by chapter, with your year in colour.' },
              ].map((row, i) => (
                <motion.div
                  key={row.t}
                  className="flex gap-4"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.15, duration: 0.6, ease: easeOut }}
                >
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-card">
                    <Icon name={row.icon} size={22} />
                    <span className="t-display absolute -right-2 -top-2 text-[22px] text-seal">{i + 1}</span>
                  </div>
                  <div>
                    <div className="text-[17px] font-[620]">{row.t}</div>
                    <div className="t-serif mt-0.5 text-[16px] leading-snug text-ink-2">{row.s}</div>
                  </div>
                </motion.div>
              ))}
            </div>
            <motion.div
              className="mt-8 flex items-center gap-3 rounded-2xl border border-dashed border-ink/20 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              <WaxSeal size={42} seal="marigold" />
              <p className="text-[13.5px] leading-snug text-ink-2">
                Can’t wait? Earn <b className="text-ink">peek keys</b> by writing often — each one opens a single letter early.
              </p>
            </motion.div>
            <div className="mt-auto pb-4 pt-6">
              <Button size="lg" className="w-full" onClick={next}>
                Lovely
              </Button>
            </div>
          </motion.section>
        )}

        {step === 2 && (
          <motion.section
            key="s2"
            className="flex flex-1 flex-col"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: easeOut }}
          >
            <h2 className="t-display mt-12 text-[52px] leading-[0.95]">
              Who’s writing
              <br />
              <em>to {year}?</em>
            </h2>
            <label className="mt-10 block">
              <span className="t-label text-ink-3">Your name</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First name is perfect"
                className="t-display mt-2 w-full border-b-2 border-ink/15 bg-transparent pb-2 text-[40px] outline-none transition-colors placeholder:text-ink/20 focus:border-seal"
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && set({ name: name.trim(), onboarded: true })}
              />
            </label>
            <div className="mt-8 flex items-start gap-3 text-[13.5px] leading-snug text-ink-2">
              <Icon name="lock" size={18} className="mt-0.5 shrink-0 text-moss" />
              <span>
                Everything stays on this phone. No account, no cloud, no one else reading. You can export a backup any time.
              </span>
            </div>
            <div className="mt-auto pb-4 pt-6">
              <Button
                size="lg"
                variant="seal"
                className="w-full"
                disabled={!name.trim()}
                onClick={() => {
                  haptic.success()
                  set({ name: name.trim(), onboarded: true })
                }}
              >
                Start my year
              </Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
