import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Button, Chip, Label, Sheet, spring, easeOut } from '../../components/ui'
import { Icon } from '../../components/art/Icon'
import { Sticker } from '../../components/art/Stickers'
import { WaxSeal } from '../../components/art/Seal'
import { CategoryStamp, MoodMark, Waveform } from '../../components/bits'
import { CATEGORY_COLORS, CATEGORY_GLYPHS, MOOD_COLORS, MOOD_GLYPHS, PAPERS, SEALS, STICKER_PACKS } from '../../lib/catalog'
import type { Category, MoodId, MusicRef, PaperId, SealId } from '../../lib/db'
import { db } from '../../lib/db'
import { audioPeaks, useObjectUrl } from '../../lib/media'
import { dictationSupported, haptic, startDictation, type Dictation } from '../../lib/native'
import { useMusicHold } from '../../lib/music'
import { fmtDuration, uid } from '../../lib/time'
import { youtubeId, ytThumb, ytTitle } from '../../lib/youtube'
import { useMoods, type Progress } from '../../lib/data'

/* ───────────── Voice note ───────────── */

export interface Recorded {
  blob: Blob
  duration: number
  peaks: number[]
}

function pickMime(): string | undefined {
  const opts = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
  return opts.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t))
}

export function RecordSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (r: Recorded) => void }) {
  // silence the soundtrack so the microphone only hears you
  useMusicHold(open)
  const [phase, setPhase] = useState<'idle' | 'rec' | 'done'>('idle')
  const [levels, setLevels] = useState<number[]>(Array(40).fill(0.05))
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<Recorded>()
  const [error, setError] = useState<string>()
  const [playing, setPlaying] = useState(false)
  const rec = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const raf = useRef(0)
  const audioEl = useRef<HTMLAudioElement | null>(null)
  const url = useObjectUrl(result?.blob)

  const cleanup = () => {
    cancelAnimationFrame(raf.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    void ctx.current?.close().catch(() => {})
    stream.current = null
    ctx.current = null
  }

  useEffect(() => {
    if (!open) {
      if (rec.current?.state === 'recording') rec.current.stop()
      cleanup()
      audioEl.current?.pause()
      setPhase('idle')
      setResult(undefined)
      setError(undefined)
      setElapsed(0)
      setLevels(Array(40).fill(0.05))
    }
  }, [open])

  const start = async () => {
    setError(undefined)
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      stream.current = s
      const mime = pickMime()
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      r.onstop = async () => {
        cleanup()
        const blob = new Blob(chunks, { type: r.mimeType || mime || 'audio/webm' })
        const { peaks, duration } = await audioPeaks(blob)
        setResult({ blob, peaks, duration: duration || elapsedRef.current })
        setPhase('done')
      }
      rec.current = r
      r.start(250)
      haptic.thud()
      const ac = new AudioContext()
      ctx.current = ac
      const an = ac.createAnalyser()
      an.fftSize = 512
      ac.createMediaStreamSource(s).connect(an)
      const buf = new Uint8Array(an.fftSize)
      const t0 = performance.now()
      let last = 0
      const loop = (t: number) => {
        raf.current = requestAnimationFrame(loop)
        if (t - last < 60) return
        last = t
        an.getByteTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) sum += ((buf[i] - 128) / 128) ** 2
        const rms = Math.min(1, Math.sqrt(sum / buf.length) * 4.2)
        setLevels((l) => [...l.slice(1), Math.max(0.05, rms)])
        const el = (performance.now() - t0) / 1000
        elapsedRef.current = el
        setElapsed(el)
        if (el > 180) stop()
      }
      raf.current = requestAnimationFrame(loop)
      setPhase('rec')
    } catch {
      setError('Microphone access is needed to record. Check your permissions and try again.')
    }
  }
  const elapsedRef = useRef(0)

  const stop = () => {
    haptic.tap()
    if (rec.current?.state === 'recording') rec.current.stop()
  }

  const togglePlay = () => {
    if (!url) return
    if (!audioEl.current || audioEl.current.src !== url) {
      audioEl.current?.pause()
      audioEl.current = new Audio(url)
      audioEl.current.onended = () => setPlaying(false)
    }
    if (playing) audioEl.current.pause()
    else void audioEl.current.play()
    setPlaying(!playing)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Voice note">
      <p className="t-serif -mt-1 text-[16px] italic text-ink-3">Say it the way you’d say it to a friend. Up to three minutes.</p>
      <div className="mt-6 flex h-[120px] items-center justify-center gap-[3px]">
        {phase !== 'done' ? (
          levels.map((l, i) => (
            <motion.span
              key={i}
              className="w-[4px] rounded-full"
              animate={{ height: `${Math.max(6, l * 100)}%` }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              style={{ background: phase === 'rec' ? 'var(--seal)' : 'var(--ink-3)', opacity: phase === 'rec' ? 0.3 + (i / 40) * 0.7 : 0.25 }}
            />
          ))
        ) : (
          <div className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 shadow-[var(--shadow-card)]">
            <motion.button whileTap={{ scale: 0.9 }} onClick={togglePlay} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
              <Icon name={playing ? 'pause' : 'play'} size={18} fill={playing ? 'none' : 'currentColor'} />
            </motion.button>
            <Waveform peaks={result?.peaks ?? []} color="var(--ink)" />
            <span className="tabular text-[12.5px] text-ink-3">{fmtDuration(result?.duration ?? 0)}</span>
          </div>
        )}
      </div>
      <div className="t-display tabular mt-2 text-center text-[40px]">{fmtDuration(phase === 'done' ? result?.duration ?? 0 : elapsed)}</div>
      {error && <p className="mt-2 text-center text-[13.5px] text-seal">{error}</p>}
      <div className="mt-6 flex items-center justify-center gap-4 pb-4">
        {phase === 'idle' && (
          <motion.button whileTap={{ scale: 0.9 }} onClick={start} className="relative flex h-[84px] w-[84px] items-center justify-center rounded-full bg-seal text-white shadow-[0_12px_30px_-10px_var(--seal)]" aria-label="Start recording">
            <Icon name="mic" size={34} />
          </motion.button>
        )}
        {phase === 'rec' && (
          <motion.button whileTap={{ scale: 0.9 }} onClick={stop} className="relative flex h-[84px] w-[84px] items-center justify-center rounded-full bg-ink" aria-label="Stop recording">
            <span className="breathe absolute inset-0 rounded-full bg-seal" />
            <span className="h-7 w-7 rounded-[7px] bg-seal" />
          </motion.button>
        )}
        {phase === 'done' && result && (
          <>
            <Button variant="ghost" icon="replay" onClick={() => setPhase('idle')}>
              Redo
            </Button>
            <Button
              variant="seal"
              icon="check"
              onClick={() => {
                audioEl.current?.pause()
                onDone(result)
                onClose()
              }}
            >
              Add to letter
            </Button>
          </>
        )}
      </div>
    </Sheet>
  )
}

/* ───────────── Dictation ───────────── */

export function DictateSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (text: string) => void }) {
  useMusicHold(open)
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string>()
  const handle = useRef<Dictation | null>(null)

  useEffect(() => {
    if (!open) {
      void handle.current?.stop()
      handle.current = null
      setListening(false)
      setText('')
      setError(undefined)
    }
  }, [open])

  const toggle = async () => {
    if (listening) {
      await handle.current?.stop()
      setListening(false)
      return
    }
    setError(undefined)
    haptic.thud()
    const base = text ? text + ' ' : ''
    const r = await startDictation(
      (t) => setText(base + t),
      () => setListening(false),
    )
    if (typeof r === 'string') setError(r)
    else {
      handle.current = r
      setListening(true)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Speak it">
      <p className="t-serif -mt-1 text-[16px] italic text-ink-3">Talk, and your words appear on the page.</p>
      {!dictationSupported() && <p className="mt-3 text-[13.5px] text-seal">Voice-to-text isn’t available in this browser. It works in Chrome and in the Android app.</p>}
      <div className="card mt-5 min-h-[150px] p-4">
        {text ? (
          <p className="t-serif text-[19px] leading-relaxed">{text}</p>
        ) : (
          <p className="t-serif text-[19px] italic text-ink-3">{listening ? 'Listening…' : 'Tap the microphone and start talking.'}</p>
        )}
      </div>
      {error && <p className="mt-3 text-[13.5px] text-seal">{error}</p>}
      <div className="mt-6 flex items-center justify-center gap-4 pb-4">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggle}
          className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-full ${listening ? 'bg-ink text-paper' : 'bg-seal text-white'} shadow-[0_12px_30px_-10px_var(--seal)]`}
          aria-label={listening ? 'Stop listening' : 'Start listening'}
        >
          {listening && <span className="breathe absolute inset-0 rounded-full bg-seal" />}
          <Icon name={listening ? 'pause' : 'mic'} size={30} className="relative" />
        </motion.button>
        {text && !listening && (
          <Button
            variant="ink"
            icon="check"
            onClick={() => {
              onDone(text)
              onClose()
            }}
          >
            Add to letter
          </Button>
        )}
      </div>
    </Sheet>
  )
}

/* ───────────── Music ───────────── */

export function MusicSheet({ open, onClose, value, onDone }: { open: boolean; onClose: () => void; value?: MusicRef; onDone: (m: MusicRef | undefined) => void }) {
  const [link, setLink] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [looking, setLooking] = useState(false)
  const id = youtubeId(link)

  useEffect(() => {
    if (open) {
      setLink(value?.url ?? '')
      setTitle(value?.title ?? '')
      setArtist(value?.artist ?? '')
    }
  }, [open])

  useEffect(() => {
    if (!id) return
    let live = true
    setLooking(true)
    void ytTitle(id).then((r) => {
      if (!live) return
      setLooking(false)
      if (r.title) setTitle((t) => t || r.title!)
      if (r.artist) setArtist((a) => a || r.artist!)
    })
    return () => {
      live = false
    }
  }, [id])

  return (
    <Sheet open={open} onClose={onClose} title="The song of the day">
      <label className="block">
        <Label>YouTube link · optional</Label>
        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-line bg-card px-3.5">
          <Icon name="link" size={18} className="text-ink-3" />
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="Paste a youtube.com or youtu.be link"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
            inputMode="url"
          />
        </div>
      </label>
      <AnimatePresence>
        {id && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#1d1915] p-2.5 text-[#f3ebde]">
              <img src={ytThumb(id)} alt="" className="h-14 w-20 rounded-lg object-cover" />
              <span className="text-[13px] text-[#f3ebde]/70">{looking ? 'Looking up the title…' : 'Linked. Opens in YouTube when you tap it.'}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-5 grid grid-cols-1 gap-3">
        <label>
          <Label>Song</Label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What was playing?" className="t-display mt-1 w-full border-b border-line bg-transparent pb-1.5 text-[30px] outline-none placeholder:text-ink/20 focus:border-seal" />
        </label>
        <label>
          <Label>Artist</Label>
          <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Who sang it?" className="mt-1 w-full border-b border-line bg-transparent pb-1.5 text-[18px] outline-none placeholder:text-ink/25 focus:border-seal" />
        </label>
      </div>
      <div className="mt-7 flex gap-3 pb-4">
        {value && (
          <Button
            variant="ghost"
            icon="trash"
            onClick={() => {
              onDone(undefined)
              onClose()
            }}
          >
            Remove
          </Button>
        )}
        <Button
          className="flex-1"
          icon="music"
          disabled={!title.trim() && !id}
          onClick={() => {
            onDone({ url: link.trim() || undefined, videoId: id, title: title.trim(), artist: artist.trim() || undefined })
            onClose()
          }}
        >
          Add song
        </Button>
      </div>
    </Sheet>
  )
}

/* ───────────── Stickers ───────────── */

export function StickerSheet({ open, onClose, onPick, progress }: { open: boolean; onClose: () => void; onPick: (kind: string) => void; progress: Progress }) {
  return (
    <Sheet open={open} onClose={onClose} title="Stickers" tall>
      <p className="t-serif -mt-1 text-[16px] italic text-ink-3">Tap to stick. Drag them anywhere on the page.</p>
      {STICKER_PACKS.map((pack, pi) => {
        const unlocked = progress.packs.has(pack.id)
        return (
          <div key={pack.id} className="mt-6">
            <div className="flex items-center justify-between">
              <Label>{pack.name}</Label>
              {!unlocked && (
                <span className="flex items-center gap-1 text-[12px] font-[560] text-ink-3">
                  <Icon name="lock" size={13} /> at {pack.unlockAt} letters
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {pack.stickers.map((k, i) => (
                <motion.button
                  key={k}
                  disabled={!unlocked}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...spring, delay: pi * 0.05 + i * 0.03 }}
                  whileTap={{ scale: 0.85, rotate: -8 }}
                  onClick={() => {
                    haptic.tap()
                    onPick(k)
                    onClose()
                  }}
                  className="flex aspect-square items-center justify-center rounded-2xl bg-card disabled:cursor-not-allowed"
                  style={!unlocked ? { filter: 'grayscale(1)', opacity: 0.35 } : undefined}
                >
                  <Sticker kind={k} size={58} />
                </motion.button>
              ))}
            </div>
          </div>
        )
      })}
      <div className="h-6" />
    </Sheet>
  )
}

/* ───────────── Category ───────────── */

export function CategorySheet({ open, onClose, cats, value, onPick }: { open: boolean; onClose: () => void; cats: Category[]; value: string; onPick: (id: string) => void }) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(CATEGORY_COLORS[0])
  const [glyph, setGlyph] = useState('note')

  useEffect(() => {
    if (!open) setAdding(false)
  }, [open])

  const save = async () => {
    const c: Category = { id: uid(), name: name.trim(), color, glyph, order: cats.length }
    await db.categories.add(c)
    haptic.success()
    onPick(c.id)
    setName('')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={adding ? 'New category' : 'What kind of story?'}>
      <AnimatePresence mode="wait" initial={false}>
        {!adding ? (
          <motion.div key="list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {cats.map((c, i) => (
                <motion.button
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.025 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={() => {
                    haptic.tick()
                    onPick(c.id)
                    onClose()
                  }}
                  className="relative flex flex-col items-center gap-2 rounded-2xl border bg-card px-2 pb-3 pt-4 transition-colors"
                  style={{ borderColor: value === c.id ? c.color : 'var(--line)', boxShadow: value === c.id ? `0 0 0 1.5px ${c.color}` : undefined }}
                >
                  <CategoryStamp cat={c} size={34} tilt={i % 2 ? 3 : -3} />
                  <span className="text-center text-[12.5px] font-[580] leading-tight">{c.name}</span>
                </motion.button>
              ))}
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={() => setAdding(true)}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/25 px-2 pb-3 pt-4 text-ink-3"
              >
                <Icon name="plus" size={26} />
                <span className="text-[12.5px] font-[580]">New</span>
              </motion.button>
            </div>
            <div className="h-4" />
          </motion.div>
        ) : (
          <motion.div key="add" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.25 }}>
            <div className="flex items-center gap-4 pt-2">
              <CategoryStamp cat={{ color, glyph }} size={52} tilt={-4} />
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Gym, Garden, Grandma"
                maxLength={22}
                className="t-display min-w-0 flex-1 border-b border-line bg-transparent pb-1 text-[30px] outline-none placeholder:text-ink/20 focus:border-seal"
              />
            </div>
            <Label className="mt-6">Colour</Label>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {CATEGORY_COLORS.map((c) => (
                <button key={c} onClick={() => setColor(c)} className="h-9 w-9 rounded-full transition-transform" style={{ background: c, transform: color === c ? 'scale(1.12)' : undefined, boxShadow: color === c ? `0 0 0 3px var(--paper), 0 0 0 5px ${c}` : undefined }} aria-label={c} />
              ))}
            </div>
            <Label className="mt-6">Symbol</Label>
            <div className="mt-2.5 grid grid-cols-8 gap-1.5">
              {CATEGORY_GLYPHS.map((g) => (
                <button key={g} onClick={() => setGlyph(g)} className={`flex aspect-square items-center justify-center rounded-xl ${glyph === g ? 'bg-ink text-paper' : 'bg-card text-ink-2'}`}>
                  <Icon name={g} size={19} />
                </button>
              ))}
            </div>
            <div className="mt-7 flex gap-3 pb-4">
              <Button variant="ghost" onClick={() => setAdding(false)}>
                Back
              </Button>
              <Button className="flex-1" icon="check" disabled={!name.trim()} onClick={save}>
                Create category
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  )
}

/* ───────────── Mood ───────────── */

export function MoodSheet({ open, onClose, value, onPick }: { open: boolean; onClose: () => void; value: MoodId | null; onPick: (m: MoodId | null) => void }) {
  const moods = useMoods()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [line, setLine] = useState('')
  const [color, setColor] = useState(MOOD_COLORS[0])
  const [glyph, setGlyph] = useState(MOOD_GLYPHS[0])

  useEffect(() => {
    if (!open) setAdding(false)
  }, [open])

  const save = async () => {
    const custom = moods.filter((m) => m.custom).length
    const mood = { id: uid(), name: name.trim(), color, glyph, line: line.trim() || undefined, order: custom }
    await db.moods.add(mood)
    haptic.success()
    onPick(mood.id)
    setName('')
    setLine('')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={adding ? 'New mood' : 'How did it feel?'}>
      <AnimatePresence mode="wait" initial={false}>
        {!adding ? (
          <motion.div key="list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
            <div className="grid grid-cols-2 gap-2.5 pb-4 pt-1">
              {moods.map((m, i) => (
                <motion.button
                  key={m.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.4, ease: easeOut }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    haptic.tick()
                    onPick(value === m.id ? null : m.id)
                    onClose()
                  }}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3 text-left"
                  style={{ borderColor: value === m.id ? m.color : 'var(--line)', boxShadow: value === m.id ? `0 0 0 1.5px ${m.color}` : undefined }}
                >
                  <MoodMark mood={m.id} size={42} />
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-[620]">{m.name}</div>
                    {m.line && <div className="t-serif break-words text-[13.5px] italic text-ink-3">{m.line}</div>}
                  </div>
                </motion.button>
              ))}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setAdding(true)}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-ink/25 p-3 text-left text-ink-3"
              >
                <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-dashed border-ink/25">
                  <Icon name="plus" size={22} />
                </span>
                <span className="text-[15px] font-[600]">New mood</span>
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="add" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.25 }}>
            <div className="flex items-center gap-4 pt-2">
              <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full text-[#fffaf2]" style={{ background: color }}>
                <Icon name={glyph} size={33} stroke={1.9} />
              </span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Proud, Restless"
                maxLength={16}
                className="t-display min-w-0 flex-1 border-b border-line bg-transparent pb-1 text-[30px] outline-none placeholder:text-ink/20 focus:border-seal"
              />
            </div>
            <input
              value={line}
              onChange={(e) => setLine(e.target.value)}
              placeholder="In a few words (optional), like “buzzing all day”"
              maxLength={28}
              className="t-serif mt-4 w-full border-b border-line bg-transparent pb-1 text-[17px] italic outline-none placeholder:text-ink/25 focus:border-seal"
            />
            <Label className="mt-6">Colour</Label>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {MOOD_COLORS.map((c) => (
                <button key={c} onClick={() => setColor(c)} className="h-9 w-9 rounded-full transition-transform" style={{ background: c, transform: color === c ? 'scale(1.12)' : undefined, boxShadow: color === c ? `0 0 0 3px var(--paper), 0 0 0 5px ${c}` : undefined }} aria-label={c} />
              ))}
            </div>
            <Label className="mt-6">Symbol</Label>
            <div className="mt-2.5 grid grid-cols-8 gap-1.5">
              {MOOD_GLYPHS.map((g) => (
                <button key={g} onClick={() => setGlyph(g)} className={`flex aspect-square items-center justify-center rounded-xl ${glyph === g ? 'bg-ink text-paper' : 'bg-card text-ink-2'}`} aria-label={g}>
                  <Icon name={g} size={19} />
                </button>
              ))}
            </div>
            <div className="mt-7 flex gap-3 pb-4">
              <Button variant="ghost" onClick={() => setAdding(false)}>
                Back
              </Button>
              <Button className="flex-1" icon="check" disabled={!name.trim()} onClick={save}>
                Create mood
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  )
}

/* ───────────── Paper & wax ───────────── */

export function StyleSheet({
  open,
  onClose,
  paper,
  seal,
  onPaper,
  onSeal,
  progress,
}: {
  open: boolean
  onClose: () => void
  paper: PaperId
  seal: SealId
  onPaper: (p: PaperId) => void
  onSeal: (s: SealId) => void
  progress: Progress
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Paper & wax">
      <Label className="pt-1">Paper</Label>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {PAPERS.map((p) => {
          const ok = progress.papers.has(p.id)
          return (
            <motion.button
              key={p.id}
              whileTap={ok ? { scale: 0.94 } : { x: [0, -4, 4, -2, 0] }}
              onClick={() => {
                if (!ok) return haptic.tap()
                haptic.tick()
                onPaper(p.id)
              }}
              className="text-left"
            >
              <div
                className={`paper-${p.id} relative h-24 rounded-xl border transition-shadow`}
                style={{ borderColor: 'var(--line)', boxShadow: paper === p.id ? '0 0 0 2px var(--seal)' : 'var(--shadow-card)' }}
              >
                <div className="t-display absolute left-3 top-2.5 text-[22px]" style={{ color: 'var(--page-ink)' }}>
                  Aa
                </div>
                {!ok && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-paper/70 backdrop-blur-[1px]">
                    <Icon name="lock" size={18} />
                    <span className="mt-1 text-[11px] font-[600]">{p.unlockAt} letters</span>
                  </div>
                )}
              </div>
              <div className="mt-1.5 text-[12.5px] font-[580]">{p.name}</div>
            </motion.button>
          )
        })}
      </div>
      <Label className="mt-7">Wax seal</Label>
      <div className="mt-3 grid grid-cols-6 gap-1.5 pb-5">
        {SEALS.map((s) => {
          const ok = progress.seals.has(s.id)
          return (
            <motion.button
              key={s.id}
              whileTap={ok ? { scale: 0.88, rotate: -10 } : { x: [0, -4, 4, -2, 0] }}
              onClick={() => {
                if (!ok) return haptic.tap()
                haptic.tick()
                onSeal(s.id)
              }}
              className="flex flex-col items-center gap-1"
            >
              <div className="relative rounded-full p-0.5" style={{ boxShadow: seal === s.id ? '0 0 0 2px var(--seal)' : undefined, filter: ok ? undefined : 'grayscale(1) opacity(.35)' }}>
                <WaxSeal seal={s.id} size={46} />
                {!ok && <Icon name="lock" size={16} className="absolute inset-0 m-auto text-ink" />}
              </div>
              <span className="text-[10.5px] font-[580] text-ink-3">{ok ? s.name : `${s.unlockAt}`}</span>
            </motion.button>
          )
        })}
      </div>
      <Chip className="mb-4" icon="check" onClick={onClose}>
        Done
      </Chip>
    </Sheet>
  )
}
