import { motion } from 'motion/react'
import type { Category, Memory } from '../lib/db'
import { CategoryStamp, MoodMark, MusicCard, Polaroid, VoiceNote } from './bits'
import { Sticker } from './art/Stickers'
import { fmtShort, MONTHS, parseDay, WEEKDAYS } from '../lib/time'
import { moodById } from '../lib/catalog'
import { easeOut } from './ui'

const TILTS = [-3.5, 2.8, -1.6, 4, -4.4, 1.4]

export function PhotoCollage({ ids, caption, width = 340 }: { ids: string[]; caption?: string; width?: number }) {
  if (!ids.length) return null
  if (ids.length === 1)
    return (
      <div className="flex justify-center py-2">
        <Polaroid id={ids[0]} tilt={-2} width={width * 0.8} aspect={4 / 5} caption={caption} />
      </div>
    )
  if (ids.length === 2)
    return (
      <div className="relative py-3" style={{ height: width * 0.86 }}>
        <div className="absolute left-0 top-2">
          <Polaroid id={ids[0]} tilt={-5} width={width * 0.6} aspect={4 / 5} caption={caption} />
        </div>
        <div className="absolute right-0 top-[22%]">
          <Polaroid id={ids[1]} tilt={4.5} width={width * 0.56} aspect={1} />
        </div>
      </div>
    )
  return (
    <div className="flex flex-wrap justify-center gap-x-1 py-3">
      {ids.map((id, i) => (
        <div key={id} style={{ marginTop: i % 2 ? 18 : 0, marginBottom: -6 }}>
          <Polaroid id={id} tilt={TILTS[i % TILTS.length]} width={width * 0.47} aspect={1} caption={i === 0 ? caption : undefined} />
        </div>
      ))}
    </div>
  )
}

export function MemoryPage({ m, cat, width = 340, animate = true }: { m: Memory; cat: Category; width?: number; animate?: boolean }) {
  const d = parseDay(m.date)
  const mood = moodById(m.mood)
  const item = (i: number) =>
    animate
      ? { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.15 + i * 0.08, duration: 0.7, ease: easeOut } }
      : {}
  return (
    <div className={`paper-${m.paper} relative rounded-[6px] px-5 pb-7 pt-5 shadow-[var(--shadow-lift)]`} style={{ color: 'var(--page-ink)' }}>
      <motion.div {...item(0)} className="flex items-start justify-between gap-3">
        <div>
          <div className="t-label" style={{ color: 'var(--page-ink-2)' }}>
            {WEEKDAYS[d.getDay()]} · {d.getDate()} {MONTHS[d.getMonth()]}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[13px]" style={{ color: 'var(--page-ink-2)' }}>
            {mood && (
              <>
                <MoodMark mood={mood.id} size={20} />
                <span className="font-[540]">{mood.name}</span>
                <span className="opacity-40">·</span>
              </>
            )}
            <span className="font-[540]" style={{ color: cat.color }}>
              {cat.name}
            </span>
          </div>
        </div>
        <CategoryStamp cat={cat} size={36} tilt={4} />
      </motion.div>

      {m.title && (
        <motion.h2 {...item(1)} className="t-display mt-4 text-[40px] leading-[0.95]">
          {m.title}
        </motion.h2>
      )}

      {m.photoIds.length > 0 && (
        <motion.div {...item(2)} className="mt-3">
          <PhotoCollage ids={m.photoIds} width={width - 40} caption={m.place || fmtShort(m.date)} />
        </motion.div>
      )}

      {m.body && (
        <motion.p {...item(3)} className="dropcap t-serif mt-4 whitespace-pre-wrap text-[18px] leading-[1.62]">
          {m.body}
        </motion.p>
      )}

      {(m.people.length > 0 || m.place) && (
        <motion.div {...item(4)} className="t-hand mt-4 text-[22px] leading-tight" style={{ color: 'var(--page-ink-2)' }}>
          {m.people.length > 0 && <>with {m.people.join(', ')}</>}
          {m.people.length > 0 && m.place && <span> · </span>}
          {m.place && <>at {m.place}</>}
        </motion.div>
      )}

      {m.audioId && (
        <motion.div {...item(5)} className="mt-5">
          <VoiceNote id={m.audioId} transcript={m.transcript} tone={m.paper === 'dusk' ? 'light' : 'ink'} />
        </motion.div>
      )}

      {m.music && (
        <motion.div {...item(6)} className="mt-4">
          <MusicCard music={m.music} />
        </motion.div>
      )}

      {m.stickers.map((s, i) => (
        <motion.div
          key={s.id}
          className="pointer-events-none absolute"
          style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, x: '-50%', y: '-50%' }}
          initial={animate ? { scale: 0, rotate: s.r - 30 } : false}
          animate={{ scale: s.s, rotate: s.r }}
          transition={{ delay: 0.5 + i * 0.1, type: 'spring', stiffness: 300, damping: 14 }}
        >
          <Sticker kind={s.kind} size={78} />
        </motion.div>
      ))}
    </div>
  )
}
