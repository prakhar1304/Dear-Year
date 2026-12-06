import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { applyTimeTravel, useSettings, useUI, type Tab } from './lib/store'
import { isNative, syncStatusBar } from './lib/native'
import { App as CapApp } from '@capacitor/app'
import { handleBack } from './lib/back'
import { setMusicEnabled } from './lib/music'
import { Toast, easeOut, spring } from './components/ui'
import { Icon } from './components/art/Icon'
import { WaxSeal } from './components/art/Seal'
import { haptic } from './lib/native'
import { Onboarding } from './screens/Onboarding'
import { Today } from './screens/Today'
import { YearShelf } from './screens/YearShelf'
import { Capsules } from './screens/Capsules'
import { You } from './screens/You'
import { Composer } from './screens/Composer'
import { SealCeremony } from './screens/SealCeremony'
import { PeekSheet } from './screens/PeekSheet'
import { MemoryView } from './screens/MemoryView'
import { CapsuleBook } from './screens/capsule/CapsuleBook'

function useTheme() {
  const pref = useSettings((s) => s.theme)
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => setSystemDark(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const dark = pref === 'night' || (pref === 'auto' && systemDark)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'night' : 'paper'
    void syncStatusBar(dark, dark ? '#15120f' : '#f3ede2')
  }, [dark])
}

function useHardwareBack() {
  useEffect(() => {
    if (!isNative) return
    const sub = CapApp.addListener('backButton', () => {
      if (handleBack()) return
      const ui = useUI.getState()
      if (ui.tab !== 'today') ui.go('today')
      else void CapApp.minimizeApp()
    })
    return () => {
      void sub.then((h) => h.remove())
    }
  }, [])
}

const SCREENS: Record<Tab, () => React.JSX.Element> = {
  today: Today,
  year: YearShelf,
  capsules: Capsules,
  you: You,
}

export default function App() {
  useTheme()
  useHardwareBack()
  const musicOn = useSettings((s) => s.music)
  useEffect(() => setMusicEnabled(musicOn), [musicOn])
  const onboarded = useSettings((s) => s.onboarded)
  const tab = useUI((s) => s.tab)
  const toast = useUI((s) => s.toast)
  const Screen = SCREENS[tab]

  return (
    <div className="grain min-h-dvh">
      <div className="relative mx-auto min-h-dvh max-w-[460px]">
        <TimeTravelRibbon />
        <AnimatePresence mode="wait">
          {!onboarded ? (
            <Onboarding key="onboarding" />
          ) : (
            <motion.main
              key={tab}
              initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.38, ease: easeOut }}
              className="pb-36"
            >
              <Screen />
            </motion.main>
          )}
        </AnimatePresence>
        {onboarded && <TabBar />}
      </div>
      {/* edge-to-edge: content scrolls under a soft paper scrim instead of colliding with the status bar (zero-height on web) */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-[29]"
        style={{
          height: 'calc(var(--safe-area-inset-top, env(safe-area-inset-top)) * 1.5)',
          background: 'linear-gradient(var(--paper) 66%, transparent)',
        }}
      />
      <Composer />
      <SealCeremony />
      <PeekSheet />
      <MemoryView />
      <CapsuleBook />
      <Toast msg={toast} />
    </div>
  )
}

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'year', label: 'Year', icon: 'dots' },
  { id: 'capsules', label: 'Capsules', icon: 'envelope' },
  { id: 'you', label: 'You', icon: 'person' },
]

function TabBar() {
  const tab = useUI((s) => s.tab)
  const go = useUI((s) => s.go)
  const openComposer = useUI((s) => s.openComposer)
  const item = (t: (typeof TABS)[number]) => (
    <button
      key={t.id}
      onClick={() => {
        haptic.tick()
        go(t.id)
        window.scrollTo({ top: 0 })
      }}
      className={`relative flex flex-1 flex-col items-center gap-[3px] pb-1 pt-2 transition-colors duration-300 ${tab === t.id ? 'text-ink' : 'text-ink-3'}`}
    >
      <Icon name={t.icon} size={23} stroke={tab === t.id ? 1.9 : 1.6} />
      <span className="text-[10.5px] font-[580] tracking-[0.01em]">{t.label}</span>
      {tab === t.id && <motion.span layoutId="tabdot" transition={spring} className="absolute -bottom-0.5 h-[3px] w-5 rounded-full bg-seal" />}
    </button>
  )
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center safe-bottom">
      <motion.nav
        initial={{ y: 90 }}
        animate={{ y: 0 }}
        transition={{ ...spring, delay: 0.15 }}
        className="pointer-events-auto relative mx-3 flex w-full max-w-[436px] items-end rounded-[26px] border border-line bg-card/92 px-2 pb-1.5 shadow-[0_18px_40px_-18px_rgba(40,25,10,.45)] backdrop-blur-xl"
      >
        {TABS.slice(0, 2).map(item)}
        <div className="flex w-[78px] shrink-0 justify-center">
          <motion.button
            aria-label="Write a letter"
            onClick={() => {
              haptic.thud()
              openComposer()
            }}
            whileTap={{ scale: 0.86, rotate: -8 }}
            whileHover={{ rotate: 6 }}
            transition={spring}
            className="relative -mt-7 mb-1"
          >
            <WaxSeal size={70} glyph=" " />
            <span className="absolute inset-0 flex items-center justify-center text-[#ffe9d8]">
              <Icon name="nib" size={26} stroke={1.7} />
            </span>
          </motion.button>
        </div>
        {TABS.slice(2).map(item)}
      </motion.nav>
    </div>
  )
}

function TimeTravelRibbon() {
  const on = useSettings((s) => s.timeTravel)
  const set = useSettings((s) => s.set)
  const bump = useUI((s) => s.bump)
  if (!on) return null
  return (
    <motion.button
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      onClick={() => {
        applyTimeTravel(false)
        set({ timeTravel: false })
        bump()
      }}
      className="safe-top sticky top-0 z-30 flex w-full items-center justify-center gap-2 bg-marigold pb-2 text-[12.5px] font-[600] text-[#2a1d0c]"
    >
      <Icon name="clock" size={15} stroke={2} /> Previewing 1 January {new Date().getFullYear() + 1} · tap to return
    </motion.button>
  )
}
