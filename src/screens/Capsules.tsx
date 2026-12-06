import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { applyTimeTravel, useSettings, useUI } from '../lib/store'
import { useYears } from '../lib/data'
import { countdown, isYearOpen, now, pad, unsealAt } from '../lib/time'
import { createDemoYear, removeDemo } from '../lib/demo'
import { Button, Label, RevealText, Rise, Roll, easeOut } from '../components/ui'
import { Envelope } from '../components/art/Envelope'
import { WaxSeal } from '../components/art/Seal'
import { Icon } from '../components/art/Icon'
import { haptic } from '../lib/native'

export function Capsules() {
  const epoch = useUI((s) => s.epoch)
  const year = useMemo(() => now().getFullYear(), [epoch])
  const years = useYears()
  const setCapsule = useUI((s) => s.setCapsule)
  const say = useUI((s) => s.say)
  const [making, setMaking] = useState(false)
  const counts = useLiveQuery(async () => {
    const out: Record<number, { n: number; demo: boolean }> = {}
    for (const y of years) {
      const list = await db.memories.where('year').equals(y).toArray()
      out[y] = { n: list.length, demo: list.some((m) => m.isDemo) }
    }
    return out
  }, [years.join()])
  const states = useLiveQuery(() => db.capsules.toArray(), []) ?? []
  const openedSet = new Set(states.filter((s) => s.openedAt).map((s) => s.year))
  const past = years.filter((y) => isYearOpen(y))
  const hasDemo = Object.values(counts ?? {}).some((c) => c.demo)

  const makeSample = async () => {
    setMaking(true)
    haptic.tap()
    await createDemoYear(year - 1)
    setMaking(false)
    haptic.success()
    setCapsule(year - 1)
  }

  return (
    <div className="safe-top px-5">
      <div className="pt-2">
        <Label>Time capsules</Label>
        <RevealText text="Your years," as="h1" className="t-display mt-2 block text-[64px] leading-[0.9]" />
        <RevealText text="sealed & opened" className="t-display block text-[64px] italic leading-[0.9] text-ink-3" delay={0.25} />
      </div>

      <Rise i={1} delay={0.2} className="mt-8">
        <CurrentCapsule year={year} count={counts?.[year]?.n ?? 0} />
      </Rise>

      {past.length > 0 && (
        <Rise i={2} delay={0.2} className="mt-10">
          <Label>Opened</Label>
          <div className="mt-3 space-y-4">
            {past.map((y, i) => (
              <motion.button
                key={y}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.08, duration: 0.6, ease: easeOut }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  haptic.thud()
                  setCapsule(y)
                }}
                className="relative flex w-full items-center gap-4 overflow-hidden rounded-[24px] bg-[#1b1612] p-5 text-left text-[#f4ead9] shadow-[var(--shadow-lift)]"
              >
                <div className="absolute -right-8 -top-12 h-44 w-44 rounded-full bg-marigold/20 blur-3xl" />
                <div className="relative">
                  {!openedSet.has(y) && <span className="breathe absolute inset-0 rounded-full bg-marigold/50" />}
                  <WaxSeal size={64} seal={openedSet.has(y) ? 'ink' : 'gold'} glyph={String(y).slice(2)} />
                </div>
                <div className="relative min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="t-display text-[44px] leading-none">{y}</span>
                    {counts?.[y]?.demo && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-[640] uppercase tracking-wider">Sample</span>}
                  </div>
                  <div className="mt-1 text-[13.5px] text-[#f4ead9]/60">
                    {counts?.[y]?.n ?? '…'} {counts?.[y]?.n === 1 ? 'letter' : 'letters'} · {openedSet.has(y) ? 'read again' : 'ready to open'}
                  </div>
                </div>
                <Icon name="next" size={22} className="relative text-[#f4ead9]/60" />
              </motion.button>
            ))}
          </div>
        </Rise>
      )}

      <Rise i={3} delay={0.2} className="mt-10">
        <Label>Feel January early</Label>
        <div className="card mt-3 overflow-hidden p-5">
          <div className="flex items-start gap-4">
            <div className="relative h-[70px] w-[70px] shrink-0">
              <motion.div animate={{ rotate: [-6, 2, -6] }} transition={{ repeat: Infinity, duration: 6 }}>
                <Envelope width={70} seal="gold" stampColor="#2f7a7a" hideSeal />
              </motion.div>
              <div className="absolute left-[22px] top-[14px]">
                <WaxSeal size={26} seal="gold" />
              </div>
            </div>
            <div>
              <div className="text-[16px] font-[620]">Open a sample year</div>
              <p className="t-serif mt-0.5 text-[15px] leading-snug text-ink-3">Thirty-one letters from a made-up {year - 1}, so you can see what your own book will look like.</p>
            </div>
          </div>
          <div className="mt-4 flex gap-2.5">
            <Button className="flex-1" icon="book" onClick={makeSample} disabled={making}>
              {making ? 'Painting photos…' : hasDemo ? 'Rebuild sample' : 'Open sample'}
            </Button>
            {hasDemo && (
              <Button
                variant="ghost"
                icon="trash"
                onClick={async () => {
                  await removeDemo()
                  say('Sample year removed')
                }}
              >
                Remove
              </Button>
            )}
          </div>
          {(counts?.[year]?.n ?? 0) > 0 && <TimeTravelRow year={year} />}
        </div>
      </Rise>
    </div>
  )
}

function TimeTravelRow({ year }: { year: number }) {
  const set = useSettings((s) => s.set)
  const bump = useUI((s) => s.bump)
  const setCapsule = useUI((s) => s.setCapsule)
  return (
    <button
      onClick={() => {
        haptic.thud()
        applyTimeTravel(true)
        set({ timeTravel: true })
        bump()
        setTimeout(() => setCapsule(year), 400)
      }}
      className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-dashed border-ink/20 p-3.5 text-left"
    >
      <Icon name="clock" size={20} className="text-marigold" />
      <span className="flex-1 text-[13.5px] leading-snug text-ink-2">
        <b className="text-ink">Time-travel to 1 Jan {year + 1}</b> and preview your real {year} capsule. You can come back any time.
      </span>
    </button>
  )
}

function CurrentCapsule({ year, count }: { year: number; count: number }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const c = countdown(unsealAt(year))
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="flex items-start justify-between">
        <div>
          <Label>Still sealed</Label>
          <div className="t-display mt-1 text-[56px] leading-none">{year}</div>
          <div className="mt-1 text-[13.5px] text-ink-3">
            {count} {count === 1 ? 'letter' : 'letters'} inside
          </div>
        </div>
        <div className="relative mr-1 mt-2 h-[96px] w-[120px]">
          {[2, 1, 0].map((i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{ left: i * 8, top: i * 9 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: count > i ? 1 : 0.25, y: 0, rotate: [-4, 3, -6][i] }}
              transition={{ delay: 0.3 + (2 - i) * 0.1 }}
            >
              <Envelope width={104} hideSeal={i !== 0} seal="vermilion" stampColor={['#c8432a', '#3f5d7d', '#75896a'][i]} />
            </motion.div>
          ))}
        </div>
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2 text-center">
        {[
          ['days', String(c.days)],
          ['hours', pad(c.hours)],
          ['min', pad(c.minutes)],
          ['sec', pad(c.seconds)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-paper-2 py-3">
            <div className="t-display tabular text-[34px] leading-none">
              <Roll value={v} />
            </div>
            <div className="t-label mt-1 text-[9.5px] text-ink-3">{l}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
