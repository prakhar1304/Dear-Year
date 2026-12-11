import { animate, motion, useInView } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Category, Memory } from '../../lib/db'
import { moodById } from '../../lib/catalog'
import { fmtLong, fmtShort, MONTHS, roman } from '../../lib/time'
import type { YearStats } from '../../lib/stats'
import { wordCount } from '../../lib/stats'
import { fallbackCat, useMoods } from '../../lib/data'
import { CategoryStamp, MoodMark, Photo, VoiceNote, Vinyl } from '../../components/bits'
import { MemoryPage } from '../../components/MemoryPage'
import { WaxSeal } from '../../components/art/Seal'
import { Sticker } from '../../components/art/Stickers'
import { Icon } from '../../components/art/Icon'
import { YearDots } from '../YearShelf'
import { Button, easeOut } from '../../components/ui'
import { seasonOf, type Page, type Section } from './book'
import { haptic, openExternal } from '../../lib/native'
import { ytSearch, ytWatch } from '../../lib/youtube'

const CREAM = '#f4ead9'

export interface BookCtx {
  year: number
  name: string
  list: Memory[]
  stats: YearStats
  cats: Map<string, Category>
  allCats: Category[]
  sections: Section[]
  pages: Page[]
  filter: string | null
  setFilter: (id: string | null) => void
  go: (i: number) => void
  close: () => void
  writeNext: () => void
  isDemo: boolean
  pageIndexOf: (m: Memory) => number
}

const rise = (i: number, base = 0.15) => ({
  initial: { opacity: 0, y: 22, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { delay: base + i * 0.1, duration: 0.8, ease: easeOut },
})

function Shell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`no-scrollbar h-full overflow-y-auto px-7 pb-16 pt-[88px] text-[#f4ead9] ${className}`}>{children}</div>
}

function Kicker({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <div className="t-label" style={{ color: color ?? 'rgba(244,234,217,.5)' }}>
      {children}
    </div>
  )
}

export function CountUp({ value, delay = 0, format = (n: number) => Math.round(n).toLocaleString() }: { value: number; delay?: number; format?: (n: number) => string }) {
  const [v, setV] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true })
  useEffect(() => {
    if (!seen) return
    const c = animate(0, value, { duration: 1.6, delay, ease: [0.16, 1, 0.3, 1], onUpdate: setV })
    return () => c.stop()
  }, [seen, value])
  return <span ref={ref}>{format(v)}</span>
}

/* ───────────── Cover ───────────── */

export function Cover({ ctx }: { ctx: BookCtx }) {
  const digits = String(ctx.year).split('')
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden px-7 pb-14 pt-24 text-[#f4ead9]">
      <div>
        <motion.div {...rise(0, 0.2)} className="t-hand text-[38px] text-marigold">
          Dear {ctx.name || 'you'},
        </motion.div>
        <div className="mt-2 flex">
          {digits.map((d, i) => (
            <motion.span
              key={i}
              className="t-display inline-block text-[150px] leading-[0.82]"
              initial={{ y: 80, opacity: 0, rotate: 8 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.45 + i * 0.1 }}
            >
              {d}
            </motion.span>
          ))}
        </div>
        <motion.p {...rise(1, 0.9)} className="t-serif mt-4 text-[24px] italic leading-snug text-[#f4ead9]/75">
          was a year in {ctx.list.length === 1 ? 'one letter' : `${ctx.list.length} letters`}.
          <br />
          {ctx.list.length === 1 ? 'Small, and entirely yours.' : 'Here they are, in the order you lived them.'}
        </motion.p>
      </div>
      {[
        { k: 'sun', x: '70%', y: '14%', r: 14, d: 1.3 },
        { k: 'tape-blue', x: '58%', y: '56%', r: -18, d: 1.45 },
        { k: 'stars', x: '6%', y: '62%', r: -8, d: 1.6 },
      ].map((s) => (
        <motion.div
          key={s.k}
          className="pointer-events-none absolute"
          style={{ left: s.x, top: s.y }}
          initial={{ scale: 0, rotate: s.r - 40 }}
          animate={{ scale: 1, rotate: s.r }}
          transition={{ type: 'spring', stiffness: 200, damping: 12, delay: s.d }}
        >
          <Sticker kind={s.k} size={s.k.startsWith('tape') ? 120 : 78} />
        </motion.div>
      ))}
      <motion.div {...rise(2, 1.4)} className="flex items-end justify-between">
        <div>
          <WaxSeal seal="gold" size={52} glyph={String(ctx.year).slice(2)} />
          <div className="mt-3 text-[12.5px] font-[560] text-[#f4ead9]/50">1 January — 31 December {ctx.year}</div>
        </div>
        <motion.div animate={{ x: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} className="flex items-center gap-1.5 text-[13px] font-[600] text-[#f4ead9]/70">
          Turn the page <Icon name="next" size={16} />
        </motion.div>
      </motion.div>
    </div>
  )
}

/* ───────────── Contents ───────────── */

export function Contents({ ctx }: { ctx: BookCtx }) {
  const usedCats = ctx.allCats.filter((c) => ctx.list.some((m) => m.categoryId === c.id) || c.id === ctx.filter)
  const closingLabels: Record<string, string> = {
    categories: 'By heart',
    soundtrack: 'The soundtrack',
    voices: 'In your own voice',
    highlights: 'Pages worth rereading',
    epilogue: 'Epilogue',
  }
  const close = ctx.sections.find((s) => s.id === 'close')
  return (
    <Shell>
      <motion.div {...rise(0)}>
        <Kicker>The table of contents</Kicker>
        <h2 className="t-display mt-2 text-[64px] leading-none">Contents</h2>
      </motion.div>
      <div className="mt-8 space-y-1">
        {ctx.sections
          .filter((s) => s.id.startsWith('m'))
          .map((s, i) => {
            const mo = Number(s.id.slice(1))
            const season = seasonOf(mo)
            return (
              <motion.button key={s.id} {...rise(i, 0.25)} data-noflip onClick={() => ctx.go(s.start)} className="flex w-full items-baseline gap-3 py-1.5 text-left">
                <span className="t-display w-12 text-[22px]" style={{ color: season.accent }}>
                  {roman(i + 1)}
                </span>
                <span className="t-display text-[30px] italic">{MONTHS[mo]}</span>
                <span className="mb-1.5 flex-1 border-b border-dotted border-[#f4ead9]/25" />
                <span className="tabular text-[13px] text-[#f4ead9]/55">{s.end - s.start}</span>
              </motion.button>
            )
          })}
        {close &&
          ctx.pages.slice(close.start, close.end + 1).map((p, i) => (
            <motion.button key={p.kind} {...rise(i, 0.6)} data-noflip onClick={() => ctx.go(close.start + i)} className="flex w-full items-baseline gap-3 py-1 text-left">
              <span className="w-12" />
              <span className="t-serif text-[17px] italic text-[#f4ead9]/75">{closingLabels[p.kind]}</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#f4ead9]/15" />
            </motion.button>
          ))}
      </div>
      {usedCats.length > 1 && (
        <motion.div {...rise(1, 0.8)} className="mt-9">
          <Kicker>Read only one kind of story</Kicker>
          <div className="mt-3 flex flex-wrap gap-2" data-noflip>
            <FilterChip active={!ctx.filter} onClick={() => ctx.setFilter(null)}>
              Everything
            </FilterChip>
            {usedCats.map((c) => (
              <FilterChip key={c.id} active={ctx.filter === c.id} color={c.color} onClick={() => ctx.setFilter(ctx.filter === c.id ? null : c.id)}>
                <Icon name={c.glyph} size={14} stroke={1.9} /> {c.name}
              </FilterChip>
            ))}
          </div>
        </motion.div>
      )}
    </Shell>
  )
}

function FilterChip({ children, active, color, onClick }: { children: ReactNode; active: boolean; color?: string; onClick: () => void }) {
  return (
    <motion.button
      whileTap={{ scale: 0.93 }}
      onClick={() => {
        haptic.tick()
        onClick()
      }}
      className="flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-[580] transition-colors"
      style={{ background: active ? color ?? CREAM : 'transparent', color: active ? (color ? '#fffaf2' : '#1a140f') : CREAM, borderColor: active ? 'transparent' : 'rgba(244,234,217,.2)' }}
    >
      {children}
    </motion.button>
  )
}

/* ───────────── Numbers ───────────── */

export function Numbers({ ctx }: { ctx: BookCtx }) {
  const s = ctx.stats
  const rows: [number, string, string][] = [
    [s.letters, s.letters === 1 ? 'letter' : 'letters', 'sealed and kept'],
    [s.daysWritten, s.daysWritten === 1 ? 'day written' : 'days written', s.coverage >= 0.95 ? 'every single day' : `about one day in ${Math.max(1, Math.round(1 / Math.max(s.coverage, 0.001)))}`],
    [s.words, s.words === 1 ? 'word' : 'words', 'in your own hand'],
    [s.photos, s.photos === 1 ? 'photograph' : 'photographs', 'pressed between pages'],
    [s.songs, s.songs === 1 ? 'song' : 'songs', 'that meant something'],
    [s.voiceNotes, s.voiceNotes === 1 ? 'voice note' : 'voice notes', 'in your own voice'],
    [s.bestStreak, s.bestStreak === 1 ? 'day' : 'days', 'your longest streak'],
  ]
  return (
    <Shell>
      <motion.div {...rise(0)}>
        <Kicker>Prologue</Kicker>
        <h2 className="t-display mt-2 text-[54px] leading-[0.95]">
          This year,
          <br />
          <em>you kept…</em>
        </h2>
      </motion.div>
      <div className="mt-8 space-y-4">
        {rows
          .filter(([n]) => n > 0)
          .map(([n, unit, line], i) => (
            <motion.div key={unit + line} {...rise(i, 0.35)} className="flex items-center gap-3 border-b border-[#f4ead9]/10 pb-3">
              <span className="t-display tabular min-w-[110px] text-[58px] leading-none text-marigold">
                <CountUp value={n} delay={0.35 + i * 0.1} />
              </span>
              <span>
                <span className="block text-[17px] font-[620]">{unit}</span>
                <span className="t-serif block text-[15px] italic text-[#f4ead9]/55">{line}</span>
              </span>
            </motion.div>
          ))}
      </div>
    </Shell>
  )
}

/* ───────────── Moods ───────────── */

export function Moods({ ctx }: { ctx: BookCtx }) {
  const moods = useMoods()
  const counts = new Map<string, number>()
  for (const m of ctx.list) if (m.mood) counts.set(m.mood, (counts.get(m.mood) ?? 0) + 1)
  const max = Math.max(1, ...counts.values())
  const top = moodById(ctx.stats.topMood as never)
  return (
    <Shell>
      <motion.div {...rise(0)}>
        <Kicker>Interlude</Kicker>
        <h2 className="t-display mt-2 text-[52px] leading-[0.95]">
          The colour
          <br />
          <em>of your days</em>
        </h2>
      </motion.div>
      <motion.div {...rise(1, 0.3)} className="mt-7 rounded-[20px] bg-white/[0.04] p-4">
        <YearDots year={ctx.year} list={ctx.list} catMap={ctx.cats} colorBy="mood" dark />
      </motion.div>
      <div className="mt-6 space-y-2.5">
        {moods.filter((m) => counts.has(m.id)).map((m, i) => (
          <motion.div key={m.id} {...rise(i, 0.6)} className="flex items-center gap-3">
            <MoodMark mood={m.id} size={26} />
            <span className="w-24 truncate text-[14px] font-[580]">{m.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div className="h-full rounded-full" style={{ background: m.color }} initial={{ width: 0 }} animate={{ width: `${((counts.get(m.id) ?? 0) / max) * 100}%` }} transition={{ delay: 0.8 + i * 0.08, duration: 1, ease: easeOut }} />
            </div>
            <span className="tabular w-6 text-right text-[13px] text-[#f4ead9]/55">{counts.get(m.id)}</span>
          </motion.div>
        ))}
      </div>
      {top && (
        <motion.p {...rise(0, 1.3)} className="t-serif mt-7 text-[21px] italic leading-snug text-[#f4ead9]/80">
          Mostly <span style={{ color: top.color }}>{top.name.toLowerCase()}</span>
          {top.line ? <> — {top.line}.</> : '.'}
        </motion.p>
      )}
    </Shell>
  )
}

/* ───────────── Chapter opener ───────────── */

export function Chapter({ ctx, page }: { ctx: BookCtx; page: Extract<Page, { kind: 'chapter' }> }) {
  const season = seasonOf(page.month)
  const catCount = new Map<string, number>()
  const moodCount = new Map<string, number>()
  for (const m of page.list) {
    catCount.set(m.categoryId, (catCount.get(m.categoryId) ?? 0) + 1)
    if (m.mood) moodCount.set(m.mood, (moodCount.get(m.mood) ?? 0) + 1)
  }
  const topCat = ctx.cats.get([...catCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '')
  const topMood = moodById([...moodCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] as never)
  const photos = page.list.flatMap((m) => m.photoIds).slice(0, 3)
  const quote = [...page.list].sort((a, b) => wordCount(b.body) - wordCount(a.body))[0]
  return (
    <div className="relative h-full overflow-hidden px-7 pt-24 text-[#f4ead9]">
      <motion.div
        className="t-display pointer-events-none absolute -right-4 top-10 text-[230px] leading-none"
        style={{ color: season.accent, opacity: 0.12 }}
        initial={{ x: 60, opacity: 0 }}
        animate={{ x: 0, opacity: 0.12 }}
        transition={{ duration: 1.2, ease: easeOut }}
      >
        {roman(page.n)}
      </motion.div>
      <motion.div {...rise(0)}>
        <Kicker color={season.accent}>Chapter {roman(page.n)}</Kicker>
      </motion.div>
      <motion.h2 {...rise(1)} className="t-display mt-3 text-[92px] italic leading-[0.85]">
        {MONTHS[page.month]}
      </motion.h2>
      <motion.p {...rise(2)} className="t-serif mt-4 text-[19px] italic leading-snug text-[#f4ead9]/70">
        {page.list.length} {page.list.length === 1 ? 'letter' : 'letters'}
        {topCat && <> · mostly {topCat.name.toLowerCase()}</>}
        {topMood && <> · {topMood.line || topMood.name.toLowerCase()}</>}
      </motion.p>

      {photos.length > 0 && (
        <div className="relative mt-10 h-[230px]">
          {photos.map((id, i) => (
            <motion.div
              key={id}
              className="absolute bg-[#fffdf8] p-2 pb-6 shadow-[0_20px_40px_-14px_rgba(0,0,0,.7)]"
              style={{ left: `${8 + i * 24}%`, top: i === 1 ? 0 : 24 }}
              initial={{ y: 140, rotate: 0, opacity: 0 }}
              animate={{ y: 0, rotate: [-9, 3, 10][i], opacity: 1 }}
              transition={{ type: 'spring', stiffness: 110, damping: 15, delay: 0.5 + i * 0.12 }}
            >
              <Photo id={id} className="h-[150px] w-[130px]" />
            </motion.div>
          ))}
        </div>
      )}

      {quote?.title && (
        <motion.blockquote {...rise(4, 0.6)} className="t-display mt-8 text-[30px] leading-[1.05]" style={{ color: season.accent }}>
          “{quote.title}”
        </motion.blockquote>
      )}
    </div>
  )
}

/* ───────────── A letter ───────────── */

export function Letter({ ctx, page }: { ctx: BookCtx; page: Extract<Page, { kind: 'memory' }> }) {
  const cat = ctx.cats.get(page.m.categoryId) ?? fallbackCat
  const w = Math.min(window.innerWidth, 460) - 36
  return (
    <div className="no-scrollbar h-full overflow-y-auto px-[18px] pb-16 pt-[84px]">
      <motion.div initial={{ y: 30, rotate: 1.2, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.1 }}>
        <MemoryPage m={page.m} cat={cat} width={w} />
      </motion.div>
      <div className="t-display mt-6 text-center text-[17px] italic text-[#f4ead9]/40">— {page.pageNo} —</div>
    </div>
  )
}

/* ───────────── By heart (categories) ───────────── */

export function ByHeart({ ctx }: { ctx: BookCtx }) {
  const counts = new Map<string, number>()
  for (const m of ctx.list) counts.set(m.categoryId, (counts.get(m.categoryId) ?? 0) + 1)
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const max = rows[0]?.[1] ?? 1
  const top = ctx.cats.get(rows[0]?.[0] ?? '')
  return (
    <Shell>
      <motion.div {...rise(0)}>
        <Kicker>By heart</Kicker>
        <h2 className="t-display mt-2 text-[50px] leading-[0.95]">
          What your year
          <br />
          <em>was made of</em>
        </h2>
      </motion.div>
      {top && (
        <motion.div {...rise(1, 0.3)} className="mt-7 flex items-center gap-4 rounded-[22px] p-5" style={{ background: top.color }}>
          <CategoryStamp cat={{ color: '#fffaf0', glyph: top.glyph }} fg={top.color} size={46} tilt={-5} />
          <div className="text-[#fffaf2]">
            <div className="t-label text-[#fffaf2]/70">Most written about</div>
            <div className="t-display text-[40px] leading-none">{top.name}</div>
          </div>
        </motion.div>
      )}
      <div className="mt-6 space-y-3">
        {rows.map(([id, n], i) => {
          const c = ctx.cats.get(id) ?? fallbackCat
          return (
            <motion.button key={id} {...rise(i, 0.5)} data-noflip onClick={() => ctx.setFilter(id)} className="flex w-full items-center gap-3 text-left">
              <CategoryStamp cat={c} size={26} />
              <span className="w-28 truncate text-[14.5px] font-[580]">{c.name}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div className="h-full rounded-full" style={{ background: c.color }} initial={{ width: 0 }} animate={{ width: `${(n / max) * 100}%` }} transition={{ delay: 0.7 + i * 0.07, duration: 1, ease: easeOut }} />
              </div>
              <span className="tabular w-6 text-right text-[13px] text-[#f4ead9]/55">{n}</span>
            </motion.button>
          )
        })}
      </div>
      <motion.p {...rise(0, 1.2)} className="mt-5 text-[12.5px] text-[#f4ead9]/45">
        Tap a category to reread only those letters.
      </motion.p>
    </Shell>
  )
}

/* ───────────── Soundtrack ───────────── */

export function Soundtrack({ ctx }: { ctx: BookCtx }) {
  const songs = ctx.list.filter((m) => m.music)
  return (
    <Shell>
      <motion.div {...rise(0)} className="flex items-end justify-between">
        <div>
          <Kicker>Side A</Kicker>
          <h2 className="t-display mt-2 text-[52px] leading-[0.95]">
            The
            <br />
            <em>soundtrack</em>
          </h2>
        </div>
        <Vinyl size={96} spin />
      </motion.div>
      <div className="mt-8 space-y-1">
        {songs.map((m, i) => {
          const mu = m.music!
          const href = mu.videoId ? ytWatch(mu.videoId) : mu.url || ytSearch(`${mu.title} ${mu.artist ?? ''}`)
          return (
            <motion.button
              key={m.id}
              {...rise(i, 0.3)}
              data-noflip
              onClick={() => openExternal(href)}
              className="flex w-full items-center gap-4 rounded-2xl px-2 py-3 text-left active:bg-white/5"
            >
              <span className="t-display tabular w-7 text-[24px] text-marigold">{String(i + 1).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[16px] font-[620]">{mu.title}</div>
                <div className="truncate text-[13px] text-[#f4ead9]/55">
                  {mu.artist ? `${mu.artist} · ` : ''}
                  {fmtShort(m.date)}
                </div>
              </div>
              <Icon name="play" size={16} fill="currentColor" stroke={1} className="opacity-60" />
            </motion.button>
          )
        })}
      </div>
    </Shell>
  )
}

/* ───────────── Voices ───────────── */

export function Voices({ ctx }: { ctx: BookCtx }) {
  const notes = ctx.list.filter((m) => m.audioId)
  return (
    <Shell>
      <motion.div {...rise(0)}>
        <Kicker>Listen</Kicker>
        <h2 className="t-display mt-2 text-[52px] leading-[0.95]">
          In your
          <br />
          <em>own voice</em>
        </h2>
      </motion.div>
      <div className="mt-8 space-y-5" data-noflip>
        {notes.map((m, i) => (
          <motion.div key={m.id} {...rise(i, 0.3)}>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-[15px] font-[620]">{m.title || 'Untitled'}</span>
              <span className="text-[12.5px] text-[#f4ead9]/50">{fmtShort(m.date)}</span>
            </div>
            <VoiceNote id={m.audioId!} tone="light" transcript={m.transcript} />
          </motion.div>
        ))}
      </div>
    </Shell>
  )
}

/* ───────────── Highlights ───────────── */

export function Highlights({ ctx }: { ctx: BookCtx }) {
  const first = ctx.list[0]
  const last = ctx.list[ctx.list.length - 1]
  const longest = [...ctx.list].filter((m) => m !== first && m !== last).sort((a, b) => wordCount(b.body) - wordCount(a.body))[0]
  const busiest = ctx.stats.busiestDay
  const cards: { k: string; label: string; m?: Memory; sub: string }[] = [
    { k: 'first', label: 'The first letter', m: first, sub: first ? fmtLong(first.date) : '' },
    { k: 'longest', label: 'The longest one', m: longest, sub: longest ? `${wordCount(longest.body)} words` : '' },
    { k: 'last', label: 'The last word', m: last, sub: last ? fmtLong(last.date) : '' },
  ]
  return (
    <Shell>
      <motion.div {...rise(0)}>
        <Kicker>Bookmarks</Kicker>
        <h2 className="t-display mt-2 text-[50px] leading-[0.95]">
          Pages worth
          <br />
          <em>rereading</em>
        </h2>
      </motion.div>
      <div className="mt-8 space-y-3">
        {cards
          .filter((c) => c.m)
          .map((c, i) => (
            <motion.button
              key={c.k}
              {...rise(i, 0.3)}
              data-noflip
              onClick={() => ctx.go(ctx.pageIndexOf(c.m!))}
              className="flex w-full items-center gap-4 rounded-[20px] bg-white/[0.05] p-4 text-left"
            >
              {c.m!.photoIds[0] ? (
                <Photo id={c.m!.photoIds[0]} className="h-16 w-14 shrink-0 rounded-md" />
              ) : (
                <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-md bg-white/[0.06]">
                  <Icon name="nib" size={22} className="opacity-60" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="t-label text-[#f4ead9]/45">{c.label}</div>
                <div className="t-display mt-0.5 truncate text-[26px] leading-tight">{c.m!.title || 'Untitled'}</div>
                <div className="text-[12.5px] text-[#f4ead9]/50">{c.sub}</div>
              </div>
              <Icon name="next" size={18} className="opacity-50" />
            </motion.button>
          ))}
        {busiest && busiest.count > 1 && (
          <motion.p {...rise(4, 0.3)} className="t-serif pt-3 text-[17px] italic text-[#f4ead9]/65">
            On {fmtLong(busiest.date)} you wrote {busiest.count} letters. Something was happening.
          </motion.p>
        )}
      </div>
    </Shell>
  )
}

/* ───────────── Epilogue ───────────── */

export function Epilogue({ ctx }: { ctx: BookCtx }) {
  return (
    <div className="relative flex h-full flex-col justify-center overflow-hidden px-7 text-[#f4ead9]">
      <motion.div {...rise(0, 0.2)}>
        <Kicker>Epilogue</Kicker>
      </motion.div>
      <motion.h2 {...rise(1, 0.2)} className="t-hand mt-4 text-[44px] leading-none text-marigold">
        Dear {ctx.year + 1},
      </motion.h2>
      <motion.p {...rise(2, 0.2)} className="t-serif mt-5 text-[22px] leading-[1.45] text-[#f4ead9]/85">
        {ctx.year} is safely bound now — {ctx.list.length === 1 ? 'one letter, still here' : `${ctx.list.length} letters, every one of them still here`} whenever you want to come back.
      </motion.p>
      <motion.p {...rise(3, 0.2)} className="t-serif mt-4 text-[22px] italic leading-[1.45] text-[#f4ead9]/65">
        A new year is already listening. What will you tell it first?
      </motion.p>
      <motion.div {...rise(4, 0.2)} className="mt-10 flex flex-col gap-3" data-noflip>
        {!ctx.isDemo && (
          <Button variant="seal" size="lg" icon="nib" onClick={ctx.writeNext}>
            Write the first letter of {ctx.year + 1}
          </Button>
        )}
        <div className="flex gap-3">
          <Button variant="ghost" className="flex-1 !border-[#f4ead9]/20 !text-[#f4ead9]" icon="replay" onClick={() => ctx.go(0)}>
            Read again
          </Button>
          <Button variant="paper" className="flex-1" onClick={ctx.close}>
            Close the book
          </Button>
        </div>
      </motion.div>
      <motion.div className="pointer-events-none absolute -bottom-6 -right-6" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: -12 }} transition={{ type: 'spring', stiffness: 160, damping: 12, delay: 1.2 }}>
        <WaxSeal seal="gold" size={130} glyph={String(ctx.year + 1).slice(2)} />
      </motion.div>
    </div>
  )
}
