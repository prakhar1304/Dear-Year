import type { Memory } from '../../lib/db'
import { MONTHS } from '../../lib/time'

export type Page =
  | { kind: 'cover' }
  | { kind: 'contents' }
  | { kind: 'numbers' }
  | { kind: 'moods' }
  | { kind: 'chapter'; month: number; n: number; list: Memory[] }
  | { kind: 'memory'; m: Memory; month: number; pageNo: number }
  | { kind: 'categories' }
  | { kind: 'soundtrack' }
  | { kind: 'voices' }
  | { kind: 'highlights' }
  | { kind: 'epilogue' }

export interface Section {
  id: string
  label: string
  start: number
  end: number
}

export function buildBook(all: Memory[], filter: string | null) {
  const list = (filter ? all.filter((m) => m.categoryId === filter) : all).slice().sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1))
  const pages: Page[] = []
  const sections: Section[] = []
  const push = (id: string, label: string, ps: Page[]) => {
    if (!ps.length) return
    sections.push({ id, label, start: pages.length, end: pages.length + ps.length - 1 })
    pages.push(...ps)
  }

  push('open', 'Opening', [{ kind: 'cover' }, { kind: 'contents' }, { kind: 'numbers' }, { kind: 'moods' }])

  const byMonth = new Map<number, Memory[]>()
  for (const m of list) {
    const mo = Number(m.date.slice(5, 7)) - 1
    byMonth.set(mo, [...(byMonth.get(mo) ?? []), m])
  }
  let chapter = 0
  let pageNo = 1
  for (let mo = 0; mo < 12; mo++) {
    const ms = byMonth.get(mo)
    if (!ms) continue
    chapter++
    push(`m${mo}`, MONTHS[mo], [{ kind: 'chapter', month: mo, n: chapter, list: ms }, ...ms.map((m) => ({ kind: 'memory' as const, m, month: mo, pageNo: pageNo++ }))])
  }

  const closing: Page[] = [{ kind: 'categories' }]
  if (list.some((m) => m.music)) closing.push({ kind: 'soundtrack' })
  if (list.some((m) => m.audioId)) closing.push({ kind: 'voices' })
  closing.push({ kind: 'highlights' }, { kind: 'epilogue' })
  push('close', 'Closing', closing)

  return { pages, sections, list }
}

/* seasonal palette — the book changes colour as the year turns */
export function seasonOf(month: number) {
  if (month === 11 || month <= 1) return { bg: '#18202d', accent: '#a9c2d6', name: 'winter' }
  if (month <= 4) return { bg: '#1c271f', accent: '#b4cc98', name: 'spring' }
  if (month <= 7) return { bg: '#2c1f15', accent: '#f0b45a', name: 'summer' }
  return { bg: '#2b1918', accent: '#e8866a', name: 'autumn' }
}

export function bgFor(p: Page | undefined): string {
  if (!p) return '#15110d'
  if (p.kind === 'chapter' || p.kind === 'memory') return seasonOf(p.month).bg
  if (p.kind === 'moods') return '#17130f'
  if (p.kind === 'epilogue') return '#120e0b'
  return '#15110d'
}
