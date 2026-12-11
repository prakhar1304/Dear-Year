import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useUI } from '../lib/store'
import { fallbackCat, useCategories, useMoods, useYear } from '../lib/data'
import type { Category, Memory } from '../lib/db'
import { daysInMonth, isoDay, MONTHS, now, pad, postmark } from '../lib/time'
import { moodById } from '../lib/catalog'
import { Chip, Label, RevealText, Rise, easeOut, spring } from '../components/ui'
import { Envelope } from '../components/art/Envelope'
import { Icon } from '../components/art/Icon'
import { Sticker } from '../components/art/Stickers'
import { haptic } from '../lib/native'

export function YearShelf() {
  const epoch = useUI((s) => s.epoch)
  const year = useMemo(() => now().getFullYear(), [epoch])
  const list = useYear(year) ?? []
  const cats = useCategories()
  const [filter, setFilter] = useState<string | null>(null)
  const shown = filter ? list.filter((m) => m.categoryId === filter) : list
  const catMap = new Map(cats.map((c) => [c.id, c]))
  const counts = new Map<string, number>()
  for (const m of list) counts.set(m.categoryId, (counts.get(m.categoryId) ?? 0) + 1)
  const usedCats = cats.filter((c) => counts.has(c.id))

  const byMonth = new Map<number, Memory[]>()
  for (const m of shown) {
    const mo = Number(m.date.slice(5, 7)) - 1
    byMonth.set(mo, [...(byMonth.get(mo) ?? []), m])
  }
  const months = [...byMonth.keys()].sort((a, b) => b - a)

  return (
    <div className="safe-top px-5">
      <div className="pt-2">
        <Label>The year so far</Label>
        <div className="mt-2 flex items-end justify-between">
          <RevealText text={String(year)} className="t-display text-[104px] leading-[0.8]" stagger={0.07} />
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="pb-1 text-right">
            <div className="t-display text-[40px] leading-none">{list.length}</div>
            <div className="text-[12.5px] font-[560] text-ink-3">{list.length === 1 ? 'letter sealed' : 'letters sealed'}</div>
          </motion.div>
        </div>
      </div>

      <Rise i={1} delay={0.15} className="card mt-6 p-4">
        <YearDots year={year} list={shown} catMap={catMap} colorBy={filter ? 'category' : 'mood'} />
      </Rise>

      {usedCats.length > 0 && (
        <Rise i={2} delay={0.15} className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
          <Chip active={!filter} onClick={() => setFilter(null)}>
            All · {list.length}
          </Chip>
          {usedCats.map((c) => (
            <Chip key={c.id} active={filter === c.id} color={c.color} icon={c.glyph} onClick={() => setFilter(filter === c.id ? null : c.id)}>
              {c.name} · {counts.get(c.id)}
            </Chip>
          ))}
        </Rise>
      )}

      {list.length === 0 && <EmptyShelf year={year} />}

      <div className="mt-4">
        {months.map((mo, i) => (
          <MonthShelf key={`${mo}-${filter}`} month={mo} list={byMonth.get(mo)!} catMap={catMap} i={i} />
        ))}
      </div>
    </div>
  )
}

function MonthShelf({ month, list, catMap, i }: { month: number; list: Memory[]; catMap: Map<string, Category>; i: number }) {
  const setPeeking = useUI((s) => s.setPeeking)
  const sorted = [...list].sort((a, b) => (a.date < b.date ? 1 : -1))
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.08, duration: 0.6, ease: easeOut }} className="mt-7">
      <div className="flex items-baseline justify-between">
        <h3 className="t-display text-[34px] italic">{MONTHS[month]}</h3>
        <span className="text-[12.5px] font-[560] text-ink-3">
          {list.length} {list.length === 1 ? 'letter' : 'letters'}
        </span>
      </div>
      <div className="no-scrollbar -mx-5 mt-2 flex gap-3.5 overflow-x-auto px-5 pb-6 pt-2">
        {sorted.map((m, j) => {
          const c = catMap.get(m.categoryId) ?? fallbackCat
          return (
            <motion.button
              key={m.id}
              initial={{ opacity: 0, y: 24, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: j % 3 === 0 ? -2 : j % 3 === 1 ? 1.5 : -0.5 }}
              transition={{ ...spring, delay: 0.3 + i * 0.08 + j * 0.05 }}
              whileTap={{ scale: 0.94, rotate: 0 }}
              onClick={() => {
                haptic.tap()
                setPeeking(m.id)
              }}
              className="relative shrink-0"
            >
              <Envelope width={150} seal={m.seal} stampColor={c.color} stampGlyph={c.glyph} postmark={postmark(m.date)} broken={!!m.openedEarly} />
              {m.openedEarly && (
                <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-marigold text-[#2a1a08] shadow">
                  <Icon name="key" size={13} stroke={2} />
                </span>
              )}
            </motion.button>
          )
        })}
      </div>
    </motion.section>
  )
}

export function YearDots({
  year,
  list,
  catMap,
  colorBy = 'mood',
  dark,
}: {
  year: number
  list: Memory[]
  catMap: Map<string, Category>
  colorBy?: 'mood' | 'category'
  dark?: boolean
}) {
  useMoods() // custom mood colours
  const byDay = new Map<string, Memory>()
  for (const m of list) if (!byDay.has(m.date) || (m.mood && !byDay.get(m.date)!.mood)) byDay.set(m.date, m)
  const t = isoDay(now())
  return (
    <div className="space-y-[5px]">
      {MONTHS.map((name, mo) => (
        <div key={name} className="flex items-center gap-2">
          <span className={`w-6 shrink-0 text-[10px] font-[640] uppercase tracking-wider ${dark ? 'text-white/40' : 'text-ink-3'}`}>{name.slice(0, 3)}</span>
          <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
            {Array.from({ length: 31 }, (_, d) => {
              if (d >= daysInMonth(year, mo)) return <span key={d} />
              const iso = `${year}-${pad(mo + 1)}-${pad(d + 1)}`
              const m = byDay.get(iso)
              const color = m ? (colorBy === 'mood' ? moodById(m.mood)?.color ?? 'var(--seal)' : catMap.get(m.categoryId)?.color ?? 'var(--seal)') : undefined
              const isToday = iso === t
              return (
                <motion.span
                  key={d}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 + (mo + d) * 0.012, ...spring }}
                  className="relative aspect-square rounded-full"
                  style={{ background: color ?? (dark ? 'rgba(255,255,255,.09)' : 'color-mix(in oklab, var(--ink) 9%, transparent)') }}
                >
                  {isToday && <span className="absolute -inset-[2px] rounded-full border-[1.5px] border-seal" />}
                </motion.span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyShelf({ year }: { year: number }) {
  const openComposer = useUI((s) => s.openComposer)
  return (
    <Rise i={3} className="mt-10 flex flex-col items-center text-center">
      <div className="relative h-28 w-40">
        <motion.div className="absolute left-2 top-4" animate={{ rotate: [-8, -4, -8] }} transition={{ repeat: Infinity, duration: 5 }}>
          <Sticker kind="cloud" size={70} />
        </motion.div>
        <motion.div className="absolute right-3 top-0" animate={{ rotate: [10, 16, 10] }} transition={{ repeat: Infinity, duration: 4 }}>
          <Sticker kind="sun" size={60} />
        </motion.div>
      </div>
      <h3 className="t-display mt-2 text-[34px]">An empty shelf</h3>
      <p className="t-serif mt-1 max-w-[280px] text-[16px] italic text-ink-3">Every letter you seal in {year} will wait here until January.</p>
      <button onClick={() => openComposer()} className="mt-5 text-[14px] font-[620] text-seal underline decoration-seal/30 underline-offset-4">
        Write the first one
      </button>
    </Rise>
  )
}
