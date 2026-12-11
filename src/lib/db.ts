import Dexie, { type EntityTable } from 'dexie'

/** one of the six built-in moods, or the id of a mood the user made */
export type MoodId = BuiltInMoodId | (string & {})
export type BuiltInMoodId = 'radiant' | 'content' | 'tender' | 'calm' | 'wistful' | 'heavy'
export type PaperId = 'cream' | 'lined' | 'dots' | 'kraft' | 'dusk' | 'blush'
export type SealId = 'vermilion' | 'marigold' | 'moss' | 'ink' | 'plum' | 'gold'

export interface PlacedSticker {
  id: string
  kind: string
  /** position as a fraction of the page box (0..1) */
  x: number
  y: number
  r: number
  s: number
}

export interface MusicRef {
  url?: string
  videoId?: string
  title: string
  artist?: string
}

export interface Memory {
  id: string
  year: number
  /** YYYY-MM-DD — the day the memory belongs to */
  date: string
  createdAt: number
  title: string
  body: string
  mood: MoodId | null
  categoryId: string
  people: string[]
  place?: string
  paper: PaperId
  seal: SealId
  photoIds: string[]
  audioId?: string
  transcript?: string
  music?: MusicRef
  stickers: PlacedSticker[]
  /** set when a peek key opened this letter before January */
  openedEarly?: number
  /** a letter written to next year from the capsule epilogue */
  isLetterToNextYear?: boolean
  isDemo?: boolean
}

export interface Media {
  id: string
  kind: 'photo' | 'audio'
  blob: Blob
  w?: number
  h?: number
  duration?: number
  peaks?: number[]
  /** demo art is regenerated, never exported */
  isDemo?: boolean
}

export interface Category {
  id: string
  name: string
  color: string
  glyph: string
  order: number
  builtIn?: boolean
}

/** A mood the user made, shown after the six built-in ones. */
export interface CustomMood {
  id: string
  name: string
  color: string
  /** an icon name from the mood symbol set */
  glyph: string
  /** a few words, like "sun on everything" (optional) */
  line?: string
  order: number
}

export interface CapsuleState {
  year: number
  openedAt?: number
  lastPage?: number
}

class DearYearDB extends Dexie {
  memories!: EntityTable<Memory, 'id'>
  media!: EntityTable<Media, 'id'>
  categories!: EntityTable<Category, 'id'>
  capsules!: EntityTable<CapsuleState, 'year'>
  moods!: EntityTable<CustomMood, 'id'>

  constructor() {
    super('dear-year')
    this.version(1).stores({
      memories: 'id, year, date, categoryId, createdAt, [year+date], isDemo',
      media: 'id, kind, isDemo',
      categories: 'id, order',
      capsules: 'year',
    })
    // v2: custom moods
    this.version(2).stores({ moods: 'id, order' })
  }
}

export const db = new DearYearDB()
