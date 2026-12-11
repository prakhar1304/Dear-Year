import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePref = 'paper' | 'night' | 'auto'
export type Tab = 'today' | 'year' | 'capsules' | 'you'

interface Settings {
  name: string
  theme: ThemePref
  onboarded: boolean
  keysUsed: number
  reminderOn: boolean
  reminderTime: string
  lastCategory: string
  /** generated background music + paper/wax sounds */
  music: boolean
  set: (patch: Partial<Omit<Settings, 'set'>>) => void
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      name: '',
      theme: 'auto',
      onboarded: false,
      keysUsed: 0,
      reminderOn: false,
      reminderTime: '21:30',
      lastCategory: 'joys',
      music: true,
      set: (patch) => set(patch),
    }),
    {
      name: 'dear-year:settings',
      version: 1,
      // v0 had a "time travel" switch that faked 1 January; drop it from saved settings
      migrate: (saved) => {
        const { timeTravel: _, ...rest } = (saved ?? {}) as Record<string, unknown>
        return rest as unknown as Settings
      },
    },
  ),
)

/* ───────────── Transient UI state (overlays) ───────────── */

interface UI {
  tab: Tab
  composer: { open: boolean; date?: string; prompt?: string } | null
  sealing: string | null
  viewing: string | null
  peeking: string | null
  capsule: number | null
  toast: string | null
  /** bump() makes the clocks on Today and Capsules re-read the date */
  epoch: number
  go: (tab: Tab) => void
  openComposer: (opts?: { date?: string; prompt?: string }) => void
  closeComposer: () => void
  setSealing: (id: string | null) => void
  setViewing: (id: string | null) => void
  setPeeking: (id: string | null) => void
  setCapsule: (year: number | null) => void
  say: (msg: string) => void
  bump: () => void
}

let toastTimer: ReturnType<typeof setTimeout> | undefined

export const useUI = create<UI>((set) => ({
  tab: 'today',
  composer: null,
  sealing: null,
  viewing: null,
  peeking: null,
  capsule: null,
  toast: null,
  epoch: 0,
  go: (tab) => set({ tab }),
  openComposer: (opts) => set({ composer: { open: true, ...opts } }),
  closeComposer: () => set({ composer: null }),
  setSealing: (sealing) => set({ sealing }),
  setViewing: (viewing) => set({ viewing }),
  setPeeking: (peeking) => set({ peeking }),
  setCapsule: (capsule) => set({ capsule }),
  say: (toast) => {
    clearTimeout(toastTimer)
    set({ toast })
    toastTimer = setTimeout(() => set({ toast: null }), 2600)
  },
  bump: () => set((s) => ({ epoch: s.epoch + 1 })),
}))
