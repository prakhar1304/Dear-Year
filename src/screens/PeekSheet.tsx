import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { useEffect, useState } from 'react'
import { useSettings, useUI } from '../lib/store'
import { deleteMemory, fallbackCat, useCatMap, useMemory, useProgress } from '../lib/data'
import { db, type Memory } from '../lib/db'
import { countdown, fmtLong, isYearOpen, postmark, unsealAt } from '../lib/time'
import { moodById } from '../lib/catalog'
import { Envelope } from '../components/art/Envelope'
import { SealHalf } from '../components/art/Seal'
import { Icon } from '../components/art/Icon'
import { MoodMark } from '../components/bits'
import { Button, IconButton, easeOut } from '../components/ui'
import { haptic, useDarkStatusBar } from '../lib/native'
import { useBack } from '../lib/back'
import { sfx } from '../lib/music'

export function PeekSheet() {
  const id = useUI((s) => s.peeking)
  const setPeeking = useUI((s) => s.setPeeking)
  const setViewing = useUI((s) => s.setViewing)
  const m = useMemory(id)

  useEffect(() => {
    if (m && (m.openedEarly || isYearOpen(m.year))) {
      setPeeking(null)
      setViewing(m.id)
    }
  }, [m])

  const show = !!(m && !m.openedEarly && !isYearOpen(m.year))
  return <AnimatePresence>{show && m && <Peek key={m.id} m={m} onClose={() => setPeeking(null)} />}</AnimatePresence>
}

function Peek({ m, onClose }: { m: Memory; onClose: () => void }) {
  const cats = useCatMap()
  const cat = cats.get(m.categoryId) ?? fallbackCat
  const mood = moodById(m.mood)
  const progress = useProgress()
  const keysUsed = useSettings((s) => s.keysUsed)
  const set = useSettings((s) => s.set)
  const setViewing = useUI((s) => s.setViewing)
  const say = useUI((s) => s.say)
  const shake = useAnimationControls()
  const [arming, setArming] = useState(false)
  const [breaking, setBreaking] = useState(false)
  const [tearing, setTearing] = useState(false)
  const c = countdown(unsealAt(m.year))
  useBack(true, onClose)
  useDarkStatusBar()

  const nudge = () => {
    haptic.tap()
    void shake.start({ rotate: [0, -4, 4, -3, 2, 0], x: [0, -6, 6, -4, 2, 0], transition: { duration: 0.5 } })
  }

  const useKey = async () => {
    if (!arming) {
      setArming(true)
      haptic.tick()
      return
    }
    setBreaking(true)
    haptic.thud()
    sfx('crack')
    set({ keysUsed: keysUsed + 1 })
    await db.memories.update(m.id, { openedEarly: Date.now() })
    setTimeout(() => {
      haptic.success()
      say('Seal broken. This one’s yours to read.')
      onClose()
      setViewing(m.id)
    }, 1300)
  }

  return (
    <motion.div className="fixed inset-0 z-[65] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute inset-0 bg-[#140d07]/80 backdrop-blur-md" onClick={onClose} />
      <motion.div
        className="safe-bottom relative flex w-full max-w-[460px] flex-col items-center px-6"
        initial={{ y: 80 }}
        animate={{ y: 0 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      >
        <div className="absolute right-4 top-0">
          <IconButton icon="close" label="Close" onClick={onClose} className="bg-white/10 text-[#f4ead9]" />
        </div>
        <motion.div animate={breaking ? undefined : { y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }} className="mt-14">
          <motion.button animate={shake} onClick={nudge} className="relative block" aria-label="Sealed letter">
            <motion.div animate={breaking ? { scale: 1.04 } : { rotate: -3 }} transition={{ duration: 0.6 }}>
              <Envelope
                width={300}
                seal={m.seal}
                stampColor={cat.color}
                stampGlyph={cat.glyph}
                postmark={postmark(m.date)}
                hideSeal={breaking}
                broken={breaking}
                label={fmtLong(m.date).split(', ')[1]}
              />
            </motion.div>
            {breaking && (
              <div className="absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2">
                <div className="relative h-[72px] w-[72px]">
                  <motion.div className="absolute inset-0" initial={{ x: 0, rotate: 0 }} animate={{ x: -70, y: 80, rotate: -50, opacity: 0 }} transition={{ duration: 1.1, ease: [0.3, 0, 0.6, 1] }}>
                    <SealHalf seal={m.seal} size={72} side="left" />
                  </motion.div>
                  <motion.div className="absolute inset-0" initial={{ x: 0, rotate: 0 }} animate={{ x: 70, y: 90, rotate: 46, opacity: 0 }} transition={{ duration: 1.1, ease: [0.3, 0, 0.6, 1] }}>
                    <SealHalf seal={m.seal} size={72} side="right" />
                  </motion.div>
                </div>
              </div>
            )}
          </motion.button>
        </motion.div>

        <motion.div className="mt-9 w-full text-center text-[#f4ead9]" initial={{ opacity: 0, y: 10 }} animate={{ opacity: breaking ? 0 : 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5, ease: easeOut }}>
          <div className="t-label text-[#f4ead9]/50">Sealed letter</div>
          <h3 className="t-display mt-2 text-[44px] leading-none">
            Not yet, <em>not yet.</em>
          </h3>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13.5px] font-[560]">
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
              {cat.name}
            </span>
            {mood && (
              <span className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-3">
                <MoodMark mood={mood.id} size={22} />
                {mood.name}
              </span>
            )}
          </div>
          <p className="t-serif mx-auto mt-4 max-w-[300px] text-[16.5px] italic leading-snug text-[#f4ead9]/70">
            This opens with the rest of {m.year} in {c.days} {c.days === 1 ? 'day' : 'days'}. Or…
          </p>

          <div className="mt-6 pb-6">
            {progress.keys > 0 ? (
              <Button
                className="w-full"
                variant="paper"
                onClick={useKey}
                style={arming ? { background: '#e3a03a', color: '#2a1a08', borderColor: 'transparent' } : undefined}
              >
                <Icon name="key" size={19} />
                {arming ? 'Tap again to break the seal' : `Use a peek key · ${progress.keys} left`}
              </Button>
            ) : (
              <div className="rounded-2xl border border-white/10 p-4 text-left text-[13.5px] leading-snug text-[#f4ead9]/70">
                <div className="mb-1 flex items-center gap-2 font-[620] text-[#f4ead9]">
                  <Icon name="key" size={17} className="text-marigold" /> No peek keys yet
                </div>
                Earn one for every 10 letters you write, and for every 7-day streak.
              </div>
            )}
            <button
              className="mt-5 text-[12.5px] font-[560] text-[#f4ead9]/45 underline decoration-[#f4ead9]/20 underline-offset-4"
              onClick={async () => {
                if (!tearing) {
                  setTearing(true)
                  haptic.tick()
                  return
                }
                haptic.thud()
                await deleteMemory(m.id)
                say('Letter torn up')
                onClose()
              }}
            >
              {tearing ? 'Tap again — this deletes it unread, for good' : 'Sealed by mistake? Tear it up'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
