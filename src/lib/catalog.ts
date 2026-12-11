import type { Category, MoodId, PaperId, SealId } from './db'

/* ───────────── Categories ───────────── */

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'joys', name: 'Small joys', color: '#75896a', glyph: 'cup', order: 0, builtIn: true },
  { id: 'firsts', name: 'Firsts', color: '#d08f2a', glyph: 'spark', order: 1, builtIn: true },
  { id: 'love', name: 'Love', color: '#c8432a', glyph: 'heart', order: 2, builtIn: true },
  { id: 'family', name: 'Family', color: '#b8705a', glyph: 'home', order: 3, builtIn: true },
  { id: 'friends', name: 'Friends', color: '#3f5d7d', glyph: 'pair', order: 4, builtIn: true },
  { id: 'travel', name: 'Travel', color: '#2f7a7a', glyph: 'plane', order: 5, builtIn: true },
  { id: 'work', name: 'Work & study', color: '#5b5048', glyph: 'pencil', order: 6, builtIn: true },
  { id: 'milestones', name: 'Milestones', color: '#a8762c', glyph: 'flag', order: 7, builtIn: true },
  { id: 'hard', name: 'Hard days', color: '#7a4b6c', glyph: 'rain', order: 8, builtIn: true },
]

export const CATEGORY_COLORS = ['#c8432a', '#d08f2a', '#75896a', '#2f7a7a', '#3f5d7d', '#7a4b6c', '#b8705a', '#5b5048', '#a8762c', '#d06a8a']
export const CATEGORY_GLYPHS = ['cup', 'spark', 'heart', 'home', 'pair', 'plane', 'pencil', 'flag', 'rain', 'note', 'leaf', 'book', 'paw', 'ball', 'camera', 'fork']

/* ───────────── Moods ───────────── */

export interface Mood {
  id: MoodId
  name: string
  color: string
  /** a few words under the name; may be empty for custom moods */
  line: string
  /** icon name */
  glyph: string
  custom?: boolean
}

export const MOODS: Mood[] = [
  { id: 'radiant', name: 'Radiant', color: '#e3a03a', line: 'sun on everything', glyph: 'radiant' },
  { id: 'content', name: 'Content', color: '#8aa07a', line: 'quietly full', glyph: 'content' },
  { id: 'tender', name: 'Tender', color: '#e09a86', line: 'soft at the edges', glyph: 'tender' },
  { id: 'calm', name: 'Calm', color: '#7fa0bd', line: 'still water', glyph: 'calm' },
  { id: 'wistful', name: 'Wistful', color: '#9a7495', line: 'looking back', glyph: 'wistful' },
  { id: 'heavy', name: 'Heavy', color: '#6f6a66', line: 'a grey sky day', glyph: 'heavy' },
]

export const MOOD_COLORS = ['#e3a03a', '#d06a8a', '#c8432a', '#e09a86', '#8aa07a', '#2f7a7a', '#7fa0bd', '#3f5d7d', '#9a7495', '#6f6a66']
export const MOOD_GLYPHS = ['content', 'radiant', 'tender', 'calm', 'wistful', 'heavy', 'spark', 'heart', 'sun', 'moon', 'rain', 'leaf', 'cup', 'note', 'flag', 'paw']

// Custom moods live in the database; data.ts keeps this list current so that
// moodById() can stay a plain function that works anywhere.
let customMoods: Mood[] = []
export function setCustomMoods(list: Mood[]) {
  customMoods = list
}
export const allMoods = (): Mood[] => [...MOODS, ...customMoods]
export const moodById = (id: MoodId | null | undefined) => (id ? MOODS.find((m) => m.id === id) ?? customMoods.find((m) => m.id === id) : undefined)

/* ───────────── Papers & seals ───────────── */

export const PAPERS: { id: PaperId; name: string; unlockAt: number; swatch: string }[] = [
  { id: 'cream', name: 'Cream', unlockAt: 0, swatch: '#fbf7ee' },
  { id: 'lined', name: 'Lined', unlockAt: 0, swatch: '#f4f1ea' },
  { id: 'dots', name: 'Dot grid', unlockAt: 0, swatch: '#f8f4ec' },
  { id: 'kraft', name: 'Kraft', unlockAt: 3, swatch: '#d7c09b' },
  { id: 'dusk', name: 'Dusk', unlockAt: 10, swatch: '#1f2b42' },
  { id: 'blush', name: 'Blush', unlockAt: 30, swatch: '#f2d8cc' },
]

export const SEALS: { id: SealId; name: string; unlockAt: number; base: string; light: string; dark: string }[] = [
  { id: 'vermilion', name: 'Vermilion', unlockAt: 0, base: '#b9361f', light: '#e2603f', dark: '#7d2312' },
  { id: 'marigold', name: 'Marigold', unlockAt: 5, base: '#c4861d', light: '#eab454', dark: '#87570c' },
  { id: 'moss', name: 'Moss', unlockAt: 10, base: '#566d48', light: '#86a072', dark: '#344329' },
  { id: 'ink', name: 'Ink', unlockAt: 20, base: '#2b2a33', light: '#5a5866', dark: '#141319' },
  { id: 'plum', name: 'Plum', unlockAt: 30, base: '#6c3a5d', light: '#9c6489', dark: '#43213a' },
  { id: 'gold', name: 'Gilded', unlockAt: 50, base: '#b8913f', light: '#f3d68b', dark: '#7a5c1d' },
]
export const sealById = (id: SealId) => SEALS.find((s) => s.id === id) ?? SEALS[0]

/* ───────────── Sticker packs ───────────── */

export const STICKER_PACKS: { id: string; name: string; unlockAt: number; stickers: string[] }[] = [
  { id: 'everyday', name: 'Everyday', unlockAt: 0, stickers: ['sun', 'heart', 'sparkle', 'daisy', 'coffee', 'tape-red', 'tape-blue', 'cloud', 'arrow'] },
  { id: 'wanderer', name: 'Wanderer', unlockAt: 5, stickers: ['plane', 'ticket', 'camera', 'stamp-mountain', 'pin'] },
  { id: 'night', name: 'Night sky', unlockAt: 20, stickers: ['moon', 'stars', 'comet', 'planet'] },
  { id: 'party', name: 'Confetti', unlockAt: 50, stickers: ['balloon', 'cake', 'popper', 'confetti'] },
]

/* ───────────── Milestones ───────────── */

export interface Milestone {
  at: number
  title: string
  reward: string
}

export const MILESTONES: Milestone[] = [
  { at: 1, title: 'First seal', reward: 'Your first letter to the year' },
  { at: 3, title: 'Kraft paper', reward: 'A brown-paper page style' },
  { at: 5, title: 'Wanderer', reward: 'Travel stickers + Marigold wax' },
  { at: 10, title: 'Dusk', reward: 'Midnight-blue paper + Moss wax' },
  { at: 20, title: 'Night sky', reward: 'Moon & star stickers + Ink wax' },
  { at: 30, title: 'Blush', reward: 'Rose paper + Plum wax' },
  { at: 50, title: 'Gilded', reward: 'Confetti stickers + Gold wax' },
]

export function nextMilestone(total: number): Milestone | undefined {
  return MILESTONES.find((m) => m.at > total)
}

/* ───────────── Daily prompts ───────────── */

export const PROMPTS = [
  'What made you laugh today, even a little?',
  'Describe a sound you want to remember from today.',
  'Who did you think about today, and why?',
  'What did the light look like this evening?',
  'Something small that went right today.',
  'A conversation you want to keep.',
  'What did you eat that was worth writing down?',
  'Where were you when you felt most like yourself?',
  'What would you tell this morning’s version of you?',
  'Name a song that fits today. Why that one?',
  'What surprised you today?',
  'Write about a stranger you noticed.',
  'What are you quietly proud of right now?',
  'A smell that will bring this season back.',
  'What did you learn today — big or tiny?',
  'Describe your walk home like a film scene.',
  'What is worrying you, and what would help?',
  'A thing you saw that you wish someone else had seen too.',
  'Which moment today would you replay?',
  'What did kindness look like today?',
  'Write down the weather — inside and outside.',
  'Something you finally did after putting it off.',
  'A photo you took today. What’s just outside the frame?',
  'What does home feel like this week?',
  'Who would you call if you had good news right now?',
  'What did you notice for the first time today?',
  'Describe your room as if you’re seeing it in ten years.',
  'What are you looking forward to?',
  'What made today different from yesterday?',
  'A tiny ritual you love.',
  'What would you want 2027-you to know about today?',
]

export function promptFor(dayIndex: number): string {
  return PROMPTS[dayIndex % PROMPTS.length]
}
