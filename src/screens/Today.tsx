import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { useSettings, useUI } from '../lib/store'
import { useCatMap, useMoods, useProgress, fallbackCat } from '../lib/data'
import { STICKER_PACKS, moodById, nextMilestone, promptFor } from '../lib/catalog'
import { countdown, dayOfYear, greeting, isoDay, MONTHS, now, pad, postmark, today, unsealAt, WEEKDAYS } from '../lib/time'
import { yearProgress } from '../lib/stats'
import { Button, IconButton, Label, RevealText, Rise, Roll, easeOut, spring } from '../components/ui'
import { Icon } from '../components/art/Icon'
import { Sticker } from '../components/art/Stickers'
import { Envelope } from '../components/art/Envelope'
import { haptic } from '../lib/native'

export function Today() {
  const name = useSettings((s) => s.name)
  const epoch = useUI((s) => s.epoch)
  const openComposer = useUI((s) => s.openComposer)
  const setPeeking = useUI((s) => s.setPeeking)
  const go = useUI((s) => s.go)
  const progress = useProgress()
  const cats = useCatMap()
  const d = useMemo(() => now(), [epoch])
  const iso = today()
  const [shuffle, setShuffle] = useState(0)
  const prompt = promptFor(dayOfYear(d) + shuffle * 7)
  const todays = useLiveQuery(() => db.memories.where('date').equals(iso).toArray(), [iso]) ?? []
  const next = nextMilestone(progress.total)

  return (
    <div className="safe-top px-5">
      {/* Masthead */}
      <div className="flex items-center justify-between pt-2">
        <Label>{greeting(d)}{name ? `, ${name}` : ''}</Label>
        <div className="flex items-center gap-1.5">
          <Pill icon="drop" value={progress.streak} title="Day streak" onClick={() => go('you')} />
          <Pill icon="key" value={progress.keys} title="Peek keys" onClick={() => go('you')} />
        </div>
      </div>

      <div className="mt-3 flex items-end gap-3">
        <RevealText text={String(d.getDate())} className="t-display text-[148px] leading-[0.78]" stagger={0.08} />
        <div className="pb-1.5">
          <RevealText text={MONTHS[d.getMonth()]} className="t-display block text-[46px] italic leading-[0.9]" delay={0.15} stagger={0.03} />
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-2 text-[13px] font-[520] text-ink-3">
            {WEEKDAYS[d.getDay()]} · day {dayOfYear(d)} of {d.getFullYear()}
          </motion.div>
        </div>
      </div>

      {/* Prompt card */}
      <Rise i={1} delay={0.25} className="relative mt-8">
        <div className="absolute -left-3 -top-6 z-10 rotate-[-14deg]">
          <Sticker kind="tape-red" size={92} />
        </div>
        <motion.div whileTap={{ scale: 0.985 }} transition={spring} className="card relative rotate-[-1deg] overflow-hidden p-5 pt-6">
          <div className="flex items-center justify-between">
            <span className="t-hand text-[23px] text-seal">today’s prompt</span>
            <IconButton
              icon="shuffle"
              label="Another prompt"
              size={36}
              onClick={() => setShuffle((s) => s + 1)}
              className="-mr-1.5 text-ink-3"
            />
          </div>
          <motion.p
            key={prompt}
            initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.5, ease: easeOut }}
            className="t-serif mt-1 text-[24px] italic leading-[1.22] tracking-[-0.01em]"
          >
            {prompt}
          </motion.p>
          <Button className="mt-5 w-full" icon="nib" onClick={() => openComposer({ prompt })}>
            Write to {d.getFullYear()}
          </Button>
        </motion.div>
      </Rise>

      {/* Today's letters */}
      {todays.length > 0 && (
        <Rise i={2} delay={0.25} className="mt-9">
          <Label>Sealed today</Label>
          <div className="no-scrollbar -mx-5 mt-3 flex gap-4 overflow-x-auto px-5 pb-3">
            {todays.map((m, i) => {
              const c = cats.get(m.categoryId) ?? fallbackCat
              return (
                <motion.button
                  key={m.id}
                  initial={{ opacity: 0, y: 20, rotate: 0 }}
                  animate={{ opacity: 1, y: 0, rotate: i % 2 ? 2 : -2 }}
                  transition={{ ...spring, delay: 0.3 + i * 0.08 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    haptic.tap()
                    setPeeking(m.id)
                  }}
                  className="shrink-0"
                >
                  <Envelope width={168} seal={m.seal} stampColor={c.color} stampGlyph={c.glyph} postmark={postmark(m.date)} broken={!!m.openedEarly} />
                </motion.button>
              )
            })}
          </div>
          <p className="t-serif text-[15px] italic text-ink-3">
            {todays.length === 1 ? 'One letter' : `${todays.length} letters`} waiting for January. Not even you can peek — well, almost.
          </p>
        </Rise>
      )}

      {/* Countdown */}
      <Rise i={3} delay={0.25} className="mt-9">
        <Countdown year={d.getFullYear()} />
      </Rise>

      {/* This week */}
      <Rise i={4} delay={0.25} className="mt-9">
        <Week />
      </Rise>

      {/* Next unlock */}
      {next && (
        <Rise i={5} delay={0.25} className="mt-9">
          <button onClick={() => go('you')} className="card press flex w-full items-center gap-4 p-4 text-left">
            <div className="relative h-16 w-16 shrink-0">
              {(STICKER_PACKS.find((p) => p.unlockAt === next.at)?.stickers.slice(0, 2) ?? ['sparkle', 'heart']).map((k, i) => (
                <motion.div
                  key={k}
                  className="absolute"
                  style={{ left: i * 14, top: i * 8, filter: 'grayscale(.9) opacity(.55)' }}
                  animate={{ rotate: [i ? 8 : -8, i ? 2 : -2, i ? 8 : -8] }}
                  transition={{ repeat: Infinity, duration: 4 + i, ease: 'easeInOut' }}
                >
                  <Sticker kind={k} size={48} />
                </motion.div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <Label>Next unlock</Label>
              <div className="mt-0.5 text-[16px] font-[620]">{next.title}</div>
              <div className="text-[13px] text-ink-3">
                {next.at - progress.total} more {next.at - progress.total === 1 ? 'letter' : 'letters'} · {next.reward}
              </div>
              <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-ink/8">
                <motion.div
                  className="h-full rounded-full bg-seal"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, (progress.total / next.at) * 100)}%` }}
                  transition={{ duration: 1.2, ease: easeOut, delay: 0.6 }}
                />
              </div>
            </div>
          </button>
        </Rise>
      )}
    </div>
  )
}

function Pill({ icon, value, title, onClick }: { icon: string; value: number; title: string; onClick: () => void }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      title={title}
      aria-label={`${title}: ${value}`}
      className="flex h-8 items-center gap-1 rounded-full border border-line bg-card px-2.5 text-[13px] font-[620]"
    >
      <Icon name={icon} size={15} stroke={1.9} className={icon === 'key' ? 'text-marigold' : 'text-seal'} />
      <span className="tabular">{value}</span>
    </motion.button>
  )
}

function Countdown({ year }: { year: number }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const c = countdown(unsealAt(year))
  const yp = yearProgress()
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-ink p-5 text-paper">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-seal/25 blur-3xl" />
      <div className="relative">
        <div className="t-label text-paper/50">{year} unseals in</div>
        <div className="t-display mt-2 flex items-baseline gap-3 text-[44px] leading-none">
          <span>
            <Roll value={String(c.days)} />
            <span className="ml-1 text-[18px] italic text-paper/50">days</span>
          </span>
          <span className="tabular text-paper/85">
            <Roll value={`${pad(c.hours)}:${pad(c.minutes)}:${pad(c.seconds)}`} />
          </span>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div className="relative h-[3px] flex-1 rounded-full bg-paper/15">
            <motion.div
              className="absolute inset-y-0 left-0 rounded-full bg-paper"
              initial={{ width: 0 }}
              animate={{ width: `${yp.pct * 100}%` }}
              transition={{ duration: 1.6, ease: easeOut, delay: 0.5 }}
            />
            <motion.div
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-seal ring-4 ring-seal/25"
              initial={{ left: 0 }}
              animate={{ left: `${yp.pct * 100}%` }}
              transition={{ duration: 1.6, ease: easeOut, delay: 0.5 }}
            />
          </div>
          <span className="tabular text-[12px] text-paper/55">
            {yp.day}/{yp.total}
          </span>
        </div>
        <p className="t-serif mt-3 text-[14.5px] italic text-paper/60">At midnight on the 1st, every letter opens at once.</p>
      </div>
    </div>
  )
}

function Week() {
  useMoods() // custom mood colours
  const epoch = useUI((s) => s.epoch)
  const openComposer = useUI((s) => s.openComposer)
  const days = useMemo(() => {
    const out: Date[] = []
    const d = now()
    for (let i = 6; i >= 0; i--) out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i))
    return out
  }, [epoch])
  const isoList = days.map(isoDay)
  const mems = useLiveQuery(() => db.memories.where('date').anyOf(isoList).toArray(), [isoList.join()]) ?? []
  const byDay = new Map<string, string | null>()
  for (const m of mems) if (!byDay.has(m.date) || m.mood) byDay.set(m.date, m.mood)
  const t = today()
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <Label>This week</Label>
        <span className="text-[12.5px] text-ink-3">tap a day to backfill</span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const iso = isoList[i]
          const has = byDay.has(iso)
          const mood = moodById(byDay.get(iso) as never)
          const isToday = iso === t
          const sameYear = d.getFullYear() === now().getFullYear()
          return (
            <motion.button
              key={iso}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.05 }}
              whileTap={{ scale: 0.9 }}
              disabled={!sameYear}
              onClick={() => {
                haptic.tick()
                openComposer({ date: iso })
              }}
              className={`flex flex-col items-center gap-1.5 rounded-2xl py-2.5 ${isToday ? 'bg-card shadow-[var(--shadow-card)]' : ''} disabled:opacity-30`}
            >
              <span className="text-[10.5px] font-[620] uppercase tracking-wider text-ink-3">{WEEKDAYS[d.getDay()].slice(0, 2)}</span>
              <span className="relative flex h-8 w-8 items-center justify-center">
                {has ? (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ ...spring, delay: 0.6 + i * 0.05 }}
                    className="absolute inset-0 rounded-full"
                    style={{ background: mood?.color ?? 'var(--seal)' }}
                  />
                ) : (
                  <span className="absolute inset-0 rounded-full border border-dashed border-ink/20" />
                )}
                {isToday && !has && <span className="breathe absolute inset-0 rounded-full border border-seal" />}
                <span className={`relative text-[14px] font-[620] ${has ? 'text-[#fffaf2]' : ''}`}>{d.getDate()}</span>
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
