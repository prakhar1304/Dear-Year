import { liveQuery } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { db, type Category, type CustomMood, type Memory, type Media } from './db'
import { DEFAULT_CATEGORIES, MOODS, PAPERS, SEALS, STICKER_PACKS, setCustomMoods, type Mood } from './catalog'
import { bestStreak, currentStreak, keysEarned } from './stats'
import { now } from './time'
import { useSettings } from './store'
import { blobToDataUrl, dataUrlToBlob } from './media'

export async function ensureSeed() {
  if ((await db.categories.count()) === 0) await db.categories.bulkAdd(DEFAULT_CATEGORIES)
}

export function useCategories(): Category[] {
  return useLiveQuery(() => db.categories.orderBy('order').toArray(), []) ?? []
}

/* ───────────── Moods: the six built-in ones, then the user's own ───────────── */

let moodList: Mood[] = MOODS
const moodListeners = new Set<() => void>()
liveQuery(() => db.moods.orderBy('order').toArray()).subscribe({
  next: (rows) => {
    const custom = rows.map((r): Mood => ({ id: r.id, name: r.name, color: r.color, glyph: r.glyph, line: r.line ?? '', custom: true }))
    setCustomMoods(custom)
    moodList = [...MOODS, ...custom]
    moodListeners.forEach((l) => l())
  },
  error: (e) => console.warn('moods', e),
})

/** Every mood, built-in first. Components that show moods call this so they re-render when one is added. */
export function useMoods(): Mood[] {
  return useSyncExternalStore(
    (cb) => {
      moodListeners.add(cb)
      return () => moodListeners.delete(cb)
    },
    () => moodList,
  )
}

export function useCatMap(): Map<string, Category> {
  const cats = useCategories()
  return new Map(cats.map((c) => [c.id, c]))
}

export const fallbackCat: Category = DEFAULT_CATEGORIES[0]

export function useYear(year: number): Memory[] | undefined {
  return useLiveQuery(() => db.memories.where('year').equals(year).sortBy('date'), [year])
}

export function useMemory(id: string | null | undefined) {
  return useLiveQuery(() => (id ? db.memories.get(id) : undefined), [id])
}

/** Years that have letters, newest first. */
export function useYears(): number[] {
  return (
    useLiveQuery(async () => {
      const keys = (await db.memories.orderBy('year').uniqueKeys()) as number[]
      return keys.sort((a, b) => b - a)
    }, []) ?? []
  )
}

export interface Progress {
  total: number
  streak: number
  best: number
  keys: number
  papers: Set<string>
  seals: Set<string>
  packs: Set<string>
  ready: boolean
}

/** Everything derived from how much someone has written: streaks, keys, unlocks. */
export function useProgress(): Progress {
  const keysUsed = useSettings((s) => s.keysUsed)
  const data = useLiveQuery(async () => {
    const all = await db.memories.filter((m) => !m.isDemo).toArray()
    return { total: all.length, dates: new Set(all.map((m) => m.date)) }
  }, [])
  const total = data?.total ?? 0
  const dates = data?.dates ?? new Set<string>()
  const best = bestStreak(dates)
  return {
    total,
    streak: currentStreak(dates),
    best,
    keys: Math.max(0, keysEarned(total, best) - keysUsed),
    papers: new Set(PAPERS.filter((p) => total >= p.unlockAt).map((p) => p.id)),
    seals: new Set(SEALS.filter((p) => total >= p.unlockAt).map((p) => p.id)),
    packs: new Set(STICKER_PACKS.filter((p) => total >= p.unlockAt).map((p) => p.id)),
    ready: !!data,
  }
}

export async function deleteMemory(id: string) {
  const m = await db.memories.get(id)
  if (!m) return
  await db.transaction('rw', db.memories, db.media, async () => {
    await db.media.bulkDelete([...m.photoIds, ...(m.audioId ? [m.audioId] : [])])
    await db.memories.delete(id)
  })
}

export function currentYear() {
  return now().getFullYear()
}

/* ───────────── Backup ───────────── */

interface BackupFile {
  app: 'dear-year'
  version: 1
  exportedAt: string
  categories: Category[]
  /** added with custom moods; older backups don't have it */
  moods?: CustomMood[]
  memories: Memory[]
  media: (Omit<Media, 'blob'> & { data: string })[]
}

export async function exportBackup(): Promise<string> {
  const memories = await db.memories.filter((m) => !m.isDemo).toArray()
  const ids = new Set(memories.flatMap((m) => [...m.photoIds, ...(m.audioId ? [m.audioId] : [])]))
  const media = await db.media.bulkGet([...ids])
  const out: BackupFile = {
    app: 'dear-year',
    version: 1,
    exportedAt: new Date().toISOString(),
    categories: await db.categories.toArray(),
    moods: await db.moods.toArray(),
    memories,
    media: await Promise.all(
      media.filter((m): m is Media => !!m).map(async ({ blob, ...rest }) => ({ ...rest, data: await blobToDataUrl(blob) })),
    ),
  }
  return JSON.stringify(out)
}

export async function importBackup(text: string): Promise<number> {
  const data = JSON.parse(text) as BackupFile
  if (data.app !== 'dear-year') throw new Error('Not a Dear Year backup')
  const media: Media[] = await Promise.all(data.media.map(async ({ data: d, ...rest }) => ({ ...rest, blob: await dataUrlToBlob(d) })))
  await db.transaction('rw', [db.memories, db.media, db.categories, db.moods], async () => {
    await db.categories.bulkPut(data.categories)
    if (data.moods?.length) await db.moods.bulkPut(data.moods)
    await db.media.bulkPut(media)
    await db.memories.bulkPut(data.memories)
  })
  return data.memories.length
}
