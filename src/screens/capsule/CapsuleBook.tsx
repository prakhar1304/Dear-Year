import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Memory } from '../../lib/db'
import { useSettings, useUI } from '../../lib/store'
import { useCategories } from '../../lib/data'
import { yearStats } from '../../lib/stats'
import { haptic, useDarkStatusBar } from '../../lib/native'
import { useBack } from '../../lib/back'
import { seasonForMonth, sfx, useScene } from '../../lib/music'
import { IconButton } from '../../components/ui'
import { bgFor, buildBook, seasonOf, type Page } from './book'
import { ByHeart, Chapter, Contents, Cover, Epilogue, Highlights, Letter, Moods, Numbers, Soundtrack, Voices, type BookCtx } from './pages'
import { Unseal } from './Unseal'

export function CapsuleBook() {
  const year = useUI((s) => s.capsule)
  const set = useUI((s) => s.setCapsule)
  return <AnimatePresence>{year != null && <Book key={year} year={year} onClose={() => set(null)} />}</AnimatePresence>
}

function Dust() {
  const motes = useMemo(
    () =>
      Array.from({ length: 22 }, () => ({
        left: Math.random() * 100,
        dur: 14 + Math.random() * 18,
        delay: -Math.random() * 30,
        size: 1.5 + Math.random() * 2.5,
        o: 0.2 + Math.random() * 0.5,
      })),
    [],
  )
  return (
    <div className="dust pointer-events-none absolute inset-0 overflow-hidden">
      {motes.map((m, i) => (
        <span key={i} style={{ left: `${m.left}%`, width: m.size, height: m.size, opacity: m.o, animationDuration: `${m.dur}s`, animationDelay: `${m.delay}s` }} />
      ))}
    </div>
  )
}

function Book({ year, onClose }: { year: number; onClose: () => void }) {
  const name = useSettings((s) => s.name)
  const openComposer = useUI((s) => s.openComposer)
  const allCats = useCategories()
  const all = useLiveQuery(() => db.memories.where('year').equals(year).toArray(), [year])
  const state = useLiveQuery(async () => (await db.capsules.get(year)) ?? null, [year])
  const [stage, setStage] = useState<'unseal' | 'book' | null>(null)
  const [filter, setFilter] = useState<string | null>(null)
  const [[index, dir], setPage] = useState<[number, number]>([0, 0])
  useBack(true, onClose)
  useDarkStatusBar()

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // first time → the unsealing ceremony; afterwards straight to the book
  useEffect(() => {
    if (stage || state === undefined || all === undefined) return
    setStage(state?.openedAt ? 'book' : 'unseal')
  }, [state, all])

  const book = useMemo(() => buildBook(all ?? [], filter), [all, filter])
  const stats = useMemo(() => yearStats(year, book.list), [year, book.list])
  const cats = useMemo(() => new Map(allCats.map((c) => [c.id, c])), [allCats])
  const pages = book.pages
  const page = pages[Math.min(index, pages.length - 1)]
  const musicOn = useSettings((s) => s.music)
  const setSettings = useSettings((s) => s.set)
  // the score follows the book: a drone while you hold the seal, then each month's season
  useScene(
    stage === 'unseal' ? 'unseal' : stage === 'book' && page ? (page.kind === 'chapter' || page.kind === 'memory' ? seasonForMonth(page.month) : 'night') : null,
  )

  const go = useCallback(
    (n: number) => {
      const target = Math.max(0, Math.min(pages.length - 1, n))
      setPage(([cur]) => {
        if (target === cur) return [cur, 0]
        haptic.tick()
        sfx('page')
        return [target, target > cur ? 1 : -1]
      })
    },
    [pages.length],
  )

  useEffect(() => {
    if (stage !== 'book') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(index + 1)
      if (e.key === 'ArrowLeft') go(index - 1)
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stage, index, go])

  const opened = async () => {
    await db.capsules.put({ year, openedAt: Date.now(), lastPage: 0 })
    setStage('book')
  }

  const ctx: BookCtx = {
    year,
    name,
    list: book.list,
    stats,
    cats,
    allCats,
    sections: book.sections,
    pages,
    filter,
    setFilter: (id) => {
      setFilter(id)
      setPage([1, 0])
    },
    go,
    close: onClose,
    writeNext: () => {
      onClose()
      setTimeout(() => openComposer(), 450)
    },
    isDemo: !!all?.some((m) => m.isDemo),
    pageIndexOf: (m: Memory) => pages.findIndex((p) => p.kind === 'memory' && p.m.id === m.id),
  }

  const onTap = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement
    if (t.closest('button, a, input, textarea, [data-noflip]')) return
    const x = e.clientX / window.innerWidth
    go(x < 0.3 ? index - 1 : index + 1)
  }

  const current = book.sections.findIndex((s) => index >= s.start && index <= s.end)
  const accent = page && (page.kind === 'chapter' || page.kind === 'memory') ? seasonOf(page.month).accent : '#f0b45a'

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, backgroundColor: stage === 'book' ? bgFor(page) : '#100c09' }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
      transition={{ backgroundColor: { duration: 0.9, ease: 'easeInOut' }, opacity: { duration: 0.6 } }}
      style={{ backgroundColor: '#100c09' }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,220,170,.10),transparent_60%)]" />
      <Dust />
      <div className="relative h-dvh w-full max-w-[460px]">
        <AnimatePresence>
          {stage === 'unseal' && <Unseal key="unseal" year={year} name={name} count={all?.length ?? 0} onOpen={opened} onClose={onClose} />}
          {stage === 'book' && page && (
            <motion.div key="book" className="absolute inset-0" initial={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: 1.1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              {/* top chrome */}
              <div className="safe-top absolute inset-x-0 top-0 z-20 px-3">
                <div className="flex gap-1 px-1 pt-1">
                  {book.sections.map((s, i) => {
                    const span = s.end - s.start + 1
                    const fill = i < current ? 1 : i > current ? 0 : (index - s.start + 1) / span
                    return (
                      <button key={s.id} data-noflip onClick={() => go(s.start)} className="h-5 flex-1" style={{ flexGrow: Math.max(1, Math.sqrt(span)) }} aria-label={s.label}>
                        <div className="h-[3px] overflow-hidden rounded-full bg-white/15">
                          <motion.div className="h-full rounded-full" style={{ background: i === current ? accent : '#f4ead9' }} animate={{ width: `${fill * 100}%` }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
                        </div>
                      </button>
                    )
                  })}
                </div>
                <div className="relative flex items-center justify-between">
                  <IconButton icon="close" label="Close book" onClick={onClose} size={38} className="text-[#f4ead9]/80" />
                  <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[11.5px] font-[600] uppercase tracking-[0.16em] text-[#f4ead9]/45">{book.sections[current]?.label}</div>
                  <div className="flex items-center">
                    <IconButton
                      icon={musicOn ? 'speaker' : 'speakerOff'}
                      label={musicOn ? 'Turn music off' : 'Turn music on'}
                      onClick={() => setSettings({ music: !musicOn })}
                      size={38}
                      className={musicOn ? 'text-[#f4ead9]/80' : 'text-[#f4ead9]/40'}
                    />
                    <IconButton icon="contents" label="Contents" onClick={() => go(1)} size={38} className="text-[#f4ead9]/80" />
                  </div>
                </div>
              </div>

              {/* pages */}
              {/* pages are laid out for a 14px top / 12px bottom chrome; shift them by whatever the device's bars add */}
              <div
                className="absolute inset-x-0"
                style={{
                  perspective: 1400,
                  top: 'calc(max(var(--safe-area-inset-top, env(safe-area-inset-top)), 14px) - 14px)',
                  bottom: 'calc(max(var(--safe-area-inset-bottom, env(safe-area-inset-bottom)), 12px) - 12px)',
                }}
              >
                <AnimatePresence initial={false} custom={dir}>
                  <motion.div
                    key={`${filter}-${index}`}
                    custom={dir}
                    variants={{
                      enter: (d: number) => ({ x: d >= 0 ? '70%' : '-70%', rotateY: d >= 0 ? -22 : 22, opacity: 0, scale: 0.94 }),
                      center: { x: 0, rotateY: 0, opacity: 1, scale: 1 },
                      exit: (d: number) => ({ x: d >= 0 ? '-45%' : '45%', rotateY: d >= 0 ? 16 : -16, opacity: 0, scale: 0.9 }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: 'spring', stiffness: 210, damping: 30, opacity: { duration: 0.35 } }}
                    style={{ transformOrigin: dir >= 0 ? 'left center' : 'right center' }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.22}
                    dragDirectionLock
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -70 || info.velocity.x < -500) go(index + 1)
                      else if (info.offset.x > 70 || info.velocity.x > 500) go(index - 1)
                    }}
                    onClick={onTap}
                    className="absolute inset-0"
                  >
                    <PageView page={page} ctx={ctx} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

function PageView({ page, ctx }: { page: Page; ctx: BookCtx }) {
  switch (page.kind) {
    case 'cover':
      return <Cover ctx={ctx} />
    case 'contents':
      return <Contents ctx={ctx} />
    case 'numbers':
      return <Numbers ctx={ctx} />
    case 'moods':
      return <Moods ctx={ctx} />
    case 'chapter':
      return <Chapter ctx={ctx} page={page} />
    case 'memory':
      return <Letter ctx={ctx} page={page} />
    case 'categories':
      return <ByHeart ctx={ctx} />
    case 'soundtrack':
      return <Soundtrack ctx={ctx} />
    case 'voices':
      return <Voices ctx={ctx} />
    case 'highlights':
      return <Highlights ctx={ctx} />
    case 'epilogue':
      return <Epilogue ctx={ctx} />
  }
}
