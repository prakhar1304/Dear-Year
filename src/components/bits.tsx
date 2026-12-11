import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './art/Icon'
import { STAMP_MASK } from './art/Envelope'
import { moodById } from '../lib/catalog'
import { useMoods } from '../lib/data'
import type { Category, MoodId, MusicRef } from '../lib/db'
import { useMedia, useObjectUrl } from '../lib/media'
import { fmtDuration } from '../lib/time'
import { ytSearch, ytThumb, ytWatch } from '../lib/youtube'
import { haptic, openExternal } from '../lib/native'
import { useMusicHold } from '../lib/music'
import { spring } from './ui'

/* ───────────── Category stamp ───────────── */

export function CategoryStamp({ cat, size = 34, tilt = 0, fg = '#fffaf0' }: { cat: Pick<Category, 'color' | 'glyph'>; size?: number; tilt?: number; fg?: string }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size * 1.18,
        background: cat.color,
        WebkitMask: STAMP_MASK,
        mask: STAMP_MASK,
        padding: 3,
        outline: `1.25px solid ${fg === '#fffaf0' ? 'rgba(255,250,240,.8)' : fg}`,
        outlineOffset: -5,
        color: fg,
        transform: `rotate(${tilt}deg)`,
      }}
    >
      <Icon name={cat.glyph} size={size * 0.52} stroke={1.8} />
    </div>
  )
}

/* ───────────── Mood mark ───────────── */

export function MoodMark({ mood, size = 30, muted }: { mood: MoodId; size?: number; muted?: boolean }) {
  useMoods() // re-render once custom moods have loaded
  const m = moodById(mood)
  if (!m) return null
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: muted ? 'transparent' : m.color, color: muted ? m.color : '#fffaf2', boxShadow: muted ? `inset 0 0 0 1.5px ${m.color}` : undefined }}
    >
      <Icon name={m.glyph} size={size * 0.62} stroke={1.9} />
    </span>
  )
}

/* ───────────── Photos ───────────── */

export function Photo({ id, className = '', style }: { id: string; className?: string; style?: React.CSSProperties }) {
  const media = useMedia(id)
  const url = useObjectUrl(media?.blob)
  return (
    <div className={`overflow-hidden bg-[#e8dfcf] ${className}`} style={style}>
      {url && (
        <motion.img
          src={url}
          alt=""
          draggable={false}
          className="h-full w-full object-cover"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
        />
      )}
    </div>
  )
}

export function Polaroid({
  id,
  tilt = 0,
  caption,
  width = 200,
  aspect = 1,
}: {
  id: string
  tilt?: number
  caption?: string
  width?: number
  aspect?: number
}) {
  return (
    <div
      className="bg-[#fffdf8] p-[6%] pb-0 shadow-[0_1px_1px_rgba(0,0,0,.08),0_10px_24px_-10px_rgba(50,30,10,.45)]"
      style={{ width, transform: `rotate(${tilt}deg)` }}
    >
      <Photo id={id} style={{ aspectRatio: String(aspect) }} className="w-full" />
      <div className="t-hand flex h-[52px] items-center justify-center truncate px-1 text-[21px] leading-none text-[#3b3128]" style={{ height: width * 0.2 }}>
        {caption}
      </div>
    </div>
  )
}

/* ───────────── Voice note player ───────────── */

export function Waveform({ peaks, progress = 0, color = 'currentColor', height = 34 }: { peaks: number[]; progress?: number; color?: string; height?: number }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-[2px] overflow-hidden" style={{ height }}>
      {peaks.map((p, i) => (
        <motion.span
          key={i}
          className="min-w-[1.5px] flex-1 rounded-full"
          initial={{ scaleY: 0.1 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: i * 0.008, ...spring }}
          style={{ height: `${Math.max(10, p * 100)}%`, background: color, opacity: i / peaks.length < progress ? 1 : 0.28, maxWidth: 4 }}
        />
      ))}
    </div>
  )
}

export function VoiceNote({ id, tone = 'ink', transcript }: { id: string; tone?: 'ink' | 'light'; transcript?: string }) {
  const media = useMedia(id)
  const url = useObjectUrl(media?.blob)
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [showText, setShowText] = useState(false)
  useMusicHold(playing)
  const dur = media?.duration || audio.current?.duration || 0

  useEffect(() => {
    if (!url) return
    const a = new Audio(url)
    audio.current = a
    const onTime = () => setT(a.currentTime)
    const onEnd = () => {
      setPlaying(false)
      setT(0)
    }
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('ended', onEnd)
    return () => {
      a.pause()
      a.removeEventListener('timeupdate', onTime)
      a.removeEventListener('ended', onEnd)
    }
  }, [url])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    haptic.tap()
    if (playing) a.pause()
    else void a.play()
    setPlaying(!playing)
  }

  const fg = tone === 'light' ? '#f6efe2' : 'var(--page-ink, var(--ink))'
  return (
    <div className="rounded-2xl border border-current/10 p-3" style={{ color: fg, background: tone === 'light' ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.035)' }}>
      <div className="flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={toggle}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-seal text-[#fff7ee]"
          aria-label={playing ? 'Pause' : 'Play voice note'}
        >
          <Icon name={playing ? 'pause' : 'play'} size={18} fill={playing ? 'none' : 'currentColor'} stroke={playing ? 2.4 : 1.4} />
        </motion.button>
        <Waveform peaks={media?.peaks ?? Array(48).fill(0.3)} progress={dur ? t / dur : 0} color={fg} />
        <span className="tabular w-10 shrink-0 text-right text-[12.5px] opacity-70">{fmtDuration(playing ? t : dur)}</span>
      </div>
      {transcript && (
        <button className="mt-2 flex items-center gap-1 text-[12.5px] font-[560] opacity-70" onClick={() => setShowText(!showText)}>
          <Icon name="dictate" size={14} /> {showText ? 'Hide words' : 'Read what you said'}
        </button>
      )}
      {showText && transcript && <p className="t-serif mt-2 text-[15px] italic leading-relaxed opacity-85">“{transcript}”</p>}
    </div>
  )
}

/* ───────────── Music ───────────── */

export function Vinyl({ size = 56, spin = false, label = '#c8432a' }: { size?: number; spin?: boolean; label?: string }) {
  return (
    <motion.div
      className="shrink-0 rounded-full"
      animate={spin ? { rotate: 360 } : undefined}
      transition={spin ? { repeat: Infinity, duration: 3.2, ease: 'linear' } : undefined}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle, ${label} 0 22%, #f6efe2 22.5% 25%, ${label} 25.5% 33%, #141210 33.5%), repeating-radial-gradient(circle, #1b1815 0 1.5px, #24201c 1.5px 3px)`,
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.06), 0 6px 14px -6px rgba(0,0,0,.5)',
      }}
    >
      <div className="h-full w-full rounded-full" style={{ background: 'conic-gradient(from 30deg, transparent 0 20%, rgba(255,255,255,.12) 25%, transparent 30% 70%, rgba(255,255,255,.08) 75%, transparent 80%)' }} />
    </motion.div>
  )
}

export function MusicCard({ music, compact }: { music: MusicRef; compact?: boolean }) {
  const [thumbOk, setThumbOk] = useState(true)
  const href = music.videoId ? ytWatch(music.videoId) : music.url || ytSearch(`${music.title} ${music.artist ?? ''}`)
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={() => {
        haptic.tap()
        openExternal(href)
      }}
      className="flex w-full items-center gap-3 rounded-2xl bg-[#1d1915] p-2.5 pr-4 text-left text-[#f3ebde] shadow-[0_10px_24px_-14px_rgba(0,0,0,.6)]"
    >
      {music.videoId && thumbOk ? (
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
          <img src={ytThumb(music.videoId)} alt="" className="h-full w-full scale-[1.35] object-cover" onError={() => setThumbOk(false)} />
        </div>
      ) : (
        <Vinyl size={56} />
      )}
      <div className="min-w-0 flex-1">
        <div className="t-label mb-0.5 text-[9.5px] text-[#f3ebde]/50">{compact ? 'Song' : 'The song of this day'}</div>
        <div className="truncate text-[15px] font-[600] leading-tight">{music.title || 'Untitled song'}</div>
        {music.artist && <div className="truncate text-[13px] text-[#f3ebde]/60">{music.artist}</div>}
      </div>
      <Icon name="play" size={18} fill="currentColor" stroke={1} className="opacity-80" />
    </motion.button>
  )
}
