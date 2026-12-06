import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setTimeTravel } from './time'

export type ThemePref = 'paper' | 'night' | 'auto'
export type Tab = 'today' | 'year' | 'capsules' | 'you'

interface Settings {
  name: string
  theme: ThemePref
  onboarded: boolean
  keysUsed: number
  reminderOn: boolean
  reminderTime: string
  timeTravel: boolean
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
      timeTravel: false,
      lastCategory: 'joys',
      music: true,
      set: (patch) => set(patch),
    }),
    {
      name: 'dear-year:settings',
      onRehydrateStorage: () => (state) => {
        if (state?.timeTravel) applyTimeTravel(true)
      },
    },
  ),
)

export function applyTimeTravel(on: boolean) {
  const y = new Date().getFullYear()
  setTimeTravel(on ? new Date(y + 1, 0, 1, 9, 30).getTime() : null)
}

/* ───────────── Transient UI state (overlays) ───────────── */

interface UI {
  tab: Tab
  composer: { open: boolean; date?: string; prompt?: string } | null
  sealing: string | null
  viewing: string | null
  peeking: string | null
  capsule: number | null
  toast: string | null
  /** bumps when time travel toggles so clocks re-render */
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
