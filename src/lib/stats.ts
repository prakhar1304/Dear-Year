import type { Memory } from './db'
import { dayOfYear, daysInYear, isoDay, now, parseDay } from './time'

/** Consecutive days (ending today or yesterday) with at least one letter. */
export function currentStreak(dates: Set<string>): number {
  const d = now()
  if (!dates.has(isoDay(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (dates.has(isoDay(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export function bestStreak(dates: Set<string>): number {
  const sorted = [...dates].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const iso of sorted) {
    const d = parseDay(iso)
    if (prev && (d.getTime() - prev.getTime()) / 86_400_000 === 1) run++
    else run = 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/**
 * Peek keys — the "unlock early" currency.
 * Everyone starts with one. Every 10 letters and every 7-day streak earns another.
 */
export function keysEarned(total: number, best: number): number {
  return 1 + Math.floor(total / 10) + Math.floor(best / 7)
}

export function wordCount(s: string): number {
  return s.trim() ? s.trim().split(/\s+/).length : 0
}

export interface YearStats {
  letters: number
  photos: number
  voiceNotes: number
  songs: number
  words: number
  daysWritten: number
  coverage: number
  bestStreak: number
  topCategory?: string
  topMood?: string
  busiestDay?: { date: string; count: number }
  longest?: Memory
}

export function yearStats(year: number, list: Memory[]): YearStats {
  const dates = new Set(list.map((m) => m.date))
  const byCat = new Map<string, number>()
  const byMood = new Map<string, number>()
  const byDay = new Map<string, number>()
  let longest: Memory | undefined
  for (const m of list) {
    byCat.set(m.categoryId, (byCat.get(m.categoryId) ?? 0) + 1)
    if (m.mood) byMood.set(m.mood, (byMood.get(m.mood) ?? 0) + 1)
    byDay.set(m.date, (byDay.get(m.date) ?? 0) + 1)
    if (!longest || wordCount(m.body) > wordCount(longest.body)) longest = m
  }
  const top = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1])[0]
  const busiest = top(byDay)
  return {
    letters: list.length,
    photos: list.reduce((n, m) => n + m.photoIds.length, 0),
    voiceNotes: list.filter((m) => m.audioId).length,
    songs: list.filter((m) => m.music).length,
    words: list.reduce((n, m) => n + wordCount(m.body) + wordCount(m.transcript ?? ''), 0),
    daysWritten: dates.size,
    coverage: dates.size / daysInYear(year),
    bestStreak: bestStreak(dates),
    topCategory: top(byCat)?.[0],
    topMood: top(byMood)?.[0],
    busiestDay: busiest ? { date: busiest[0], count: busiest[1] } : undefined,
    longest,
  }
}

export function yearProgress(): { day: number; total: number; pct: number } {
  const d = now()
  const total = daysInYear(d.getFullYear())
  const day = dayOfYear(d)
  return { day, total, pct: day / total }
}
