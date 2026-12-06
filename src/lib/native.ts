import { useEffect } from 'react'
import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { StatusBar, Style } from '@capacitor/status-bar'
import { LocalNotifications } from '@capacitor/local-notifications'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export const isNative = Capacitor.isNativePlatform()

/* ───────────── Haptics: tactile feedback is half the charm ───────────── */

export const haptic = {
  tap() {
    if (isNative) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
    else navigator.vibrate?.(6)
  },
  thud() {
    if (isNative) void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {})
    else navigator.vibrate?.(28)
  },
  tick() {
    if (isNative) void Haptics.selectionChanged().catch(() => {})
    else navigator.vibrate?.(3)
  },
  success() {
    if (isNative) void Haptics.notification({ type: NotificationType.Success }).catch(() => {})
    else navigator.vibrate?.([10, 40, 18])
  },
}

export async function syncStatusBar(dark: boolean, bg: string) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  if (!isNative) return
  try {
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light })
    await StatusBar.setBackgroundColor({ color: bg })
  } catch {
    /* older android / unsupported */
  }
}

/** Dark full-screen overlays (the year book, the peek sheet) want light status-bar icons. */
let darkOverlays = 0
export function useDarkStatusBar(active = true) {
  useEffect(() => {
    if (!active) return
    darkOverlays++
    void syncStatusBar(true, '#100c09')
    return () => {
      darkOverlays--
      if (darkOverlays > 0) return
      const night = document.documentElement.dataset.theme === 'night'
      void syncStatusBar(night, night ? '#15120f' : '#f3ede2')
    }
  }, [active])
}

/* ───────────── Evening nudge (fully local notifications) ───────────── */

const NUDGES = [
  'A small letter to the year?',
  'What happened today that you want to keep?',
  'The year is listening. Two lines is enough.',
  'Seal one moment before you sleep.',
]

export async function scheduleNudge(on: boolean, time: string): Promise<boolean> {
  if (!isNative) return on
  try {
    await LocalNotifications.cancel({ notifications: [{ id: 2027 }] })
    if (!on) return false
    const perm = await LocalNotifications.requestPermissions()
    if (perm.display !== 'granted') return false
    const [hour, minute] = time.split(':').map(Number)
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 2027,
          title: 'Dear Year',
          body: NUDGES[Math.floor(Math.random() * NUDGES.length)],
          schedule: { on: { hour, minute }, allowWhileIdle: true },
          // a gentle evening nudge doesn't need to-the-minute precision — and asking for
          // "Alarms & reminders" access would bounce people into system settings
          isExactNotification: false,
        },
      ],
    })
    return true
  } catch {
    return false
  }
}

/* ───────────── Voice → text ─────────────
   Native: Android's on-device SpeechRecognizer via plugin.
   Web: the browser's SpeechRecognition where available. */

type SpeechCtor = new () => {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
  start(): void
  stop(): void
}

function webSpeech(): SpeechCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export function dictationSupported(): boolean {
  return isNative || !!webSpeech()
}

export interface Dictation {
  stop: () => Promise<void>
}

export async function startDictation(onText: (text: string, final: boolean) => void, onEnd: () => void): Promise<Dictation | string> {
  const lang = navigator.language || 'en-US'
  if (isNative) {
    try {
      const { available } = await SpeechRecognition.available()
      if (!available) return 'Speech recognition isn’t available on this device.'
      const perm = await SpeechRecognition.requestPermissions()
      if (perm.speechRecognition !== 'granted') return 'Microphone permission was declined.'
      let handle: PluginListenerHandle | undefined
      let stateHandle: PluginListenerHandle | undefined
      handle = await SpeechRecognition.addListener('partialResults', (d: { matches: string[] }) => {
        if (d.matches?.[0]) onText(d.matches[0], false)
      })
      stateHandle = await SpeechRecognition.addListener('listeningState', (d: { status: string }) => {
        if (d.status === 'stopped') {
          void handle?.remove()
          void stateHandle?.remove()
          onEnd()
        }
      })
      await SpeechRecognition.start({ language: lang, partialResults: true, popup: false, maxResults: 1 })
      return {
        stop: async () => {
          await SpeechRecognition.stop().catch(() => {})
        },
      }
    } catch (e) {
      return 'Couldn’t start listening.'
    }
  }
  const Ctor = webSpeech()
  if (!Ctor) return 'Voice-to-text isn’t supported in this browser. Try Chrome, or the Android app.'
  const rec = new Ctor()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true
  let committed = ''
  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) committed += r[0].transcript.trim() + ' '
      else interim += r[0].transcript
    }
    onText((committed + interim).trim(), !interim)
  }
  rec.onend = onEnd
  rec.onerror = () => onEnd()
  rec.start()
  return {
    stop: async () => rec.stop(),
  }
}

/* ───────────── Backups — the only way data leaves the device ───────────── */

export async function saveBackupFile(filename: string, json: string): Promise<'shared' | 'downloaded'> {
  if (isNative) {
    const res = await Filesystem.writeFile({ path: filename, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: 'Dear Year backup', url: res.uri, dialogTitle: 'Save your Dear Year backup' })
    return 'shared'
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}

export function openExternal(url: string) {
  window.open(url, '_blank', 'noopener')
}
