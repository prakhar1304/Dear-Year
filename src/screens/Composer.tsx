import { AnimatePresence, motion, useMotionValue } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useSettings, useUI } from '../lib/store'
import { db, type MoodId, type MusicRef, type PaperId, type PlacedSticker, type SealId } from '../lib/db'
import { fallbackCat, useCategories, useProgress } from '../lib/data'
import { compressImage, useObjectUrl } from '../lib/media'
import { dayOfYear, fmtLong, now, parseDay, today, uid } from '../lib/time'
import { moodById, promptFor } from '../lib/catalog'
import { haptic } from '../lib/native'
import { useBack } from '../lib/back'
import { useScene } from '../lib/music'
import { Button, IconButton, Sheet, spring, easeOut } from '../components/ui'
import { Icon } from '../components/art/Icon'
import { Sticker } from '../components/art/Stickers'
import { CategoryStamp, MoodMark, MusicCard, Waveform } from '../components/bits'
import { CategorySheet, DictateSheet, MoodSheet, MusicSheet, RecordSheet, StickerSheet, StyleSheet, type Recorded } from './composer/sheets'

interface DraftPhoto {
  id: string
  blob: Blob
  w: number
  h: number
}

type SheetId = 'record' | 'dictate' | 'music' | 'sticker' | 'category' | 'mood' | 'style' | 'discard' | null

export function Composer() {
  const state = useUI((s) => s.composer)
  const close = useUI((s) => s.closeComposer)
  return <AnimatePresence>{state?.open && <ComposerBody key="composer" date={state.date} prompt={state.prompt} onClose={close} />}</AnimatePresence>
}

function ComposerBody({ date: initialDate, prompt, onClose }: { date?: string; prompt?: string; onClose: () => void }) {
  const lastCategory = useSettings((s) => s.lastCategory)
  const setSettings = useSettings((s) => s.set)
  const setSealing = useUI((s) => s.setSealing)
  const cats = useCategories()
  const progress = useProgress()

  const [date, setDate] = useState(initialDate ?? today())
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [mood, setMood] = useState<MoodId | null>(null)
  const [categoryId, setCategoryId] = useState(lastCategory)
  const [people, setPeople] = useState('')
  const [place, setPlace] = useState('')
  const [paper, setPaper] = useState<PaperId>('cream')
  const [seal, setSeal] = useState<SealId>('vermilion')
  const [photos, setPhotos] = useState<DraftPhoto[]>([])
  const [audio, setAudio] = useState<Recorded>()
  const [music, setMusic] = useState<MusicRef>()
  const [stickers, setStickers] = useState<PlacedSticker[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [sheet, setSheet] = useState<SheetId>(null)
  const [busy, setBusy] = useState(false)
  const pageRef = useRef<HTMLDivElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const cat = cats.find((c) => c.id === categoryId) ?? cats[0] ?? fallbackCat
  const year = parseDay(date).getFullYear()
  const placeholder = prompt ?? promptFor(dayOfYear(parseDay(date)))
  const hasContent = !!(title.trim() || body.trim() || photos.length || audio || music)
  const m = moodById(mood)

  // lock page scroll under the overlay
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const tryClose = () => (hasContent ? setSheet('discard') : onClose())
  useBack(true, tryClose)
  useScene('write')
  const musicOn = useSettings((s) => s.music)

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return
    const room = 6 - photos.length
    const list = [...files].slice(0, room)
    const out: DraftPhoto[] = []
    for (const f of list) {
      try {
        const c = await compressImage(f)
        out.push({ id: uid(), ...c })
      } catch {
        /* skip unreadable */
      }
    }
    haptic.tap()
    setPhotos((p) => [...p, ...out])
  }

  const addSticker = (kind: string) => {
    const s: PlacedSticker = {
      id: uid(),
      kind,
      x: 0.22 + Math.random() * 0.56,
      y: 0.12 + Math.random() * 0.3,
      r: Math.round(Math.random() * 30 - 15),
      s: 1,
    }
    setStickers((l) => [...l, s])
    setSelected(s.id)
  }

  const sealIt = async () => {
    if (!hasContent || busy) return
    setBusy(true)
    haptic.thud()
    const id = uid()
    const audioId = audio ? uid() : undefined
    await db.transaction('rw', db.memories, db.media, async () => {
      for (const p of photos) await db.media.add({ id: p.id, kind: 'photo', blob: p.blob, w: p.w, h: p.h })
      if (audio && audioId) await db.media.add({ id: audioId, kind: 'audio', blob: audio.blob, duration: audio.duration, peaks: audio.peaks })
      await db.memories.add({
        id,
        year,
        date,
        createdAt: Date.now(),
        title: title.trim(),
        body: body.trim(),
        mood,
        categoryId: cat.id,
        people: people
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        place: place.trim() || undefined,
        paper,
        seal,
        photoIds: photos.map((p) => p.id),
        audioId,
        music,
        stickers,
      })
    })
    setSettings({ lastCategory: cat.id })
    onClose()
    setSealing(id)
  }

  const minDate = `${now().getFullYear()}-01-01`

  return (
    <motion.div
      className="fixed inset-0 z-50 flex justify-center bg-paper"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%', transition: { duration: 0.4, ease: [0.65, 0, 0.35, 1] } }}
      transition={{ type: 'spring', stiffness: 260, damping: 32 }}
    >
      <div className="relative flex h-dvh w-full max-w-[460px] flex-col">
        {/* Header */}
        <div className="safe-top flex items-center gap-2 px-3 pb-2">
          <IconButton icon="close" label="Close" onClick={tryClose} />
          <IconButton
            icon={musicOn ? 'speaker' : 'speakerOff'}
            label={musicOn ? 'Turn music off' : 'Turn music on'}
            onClick={() => setSettings({ music: !musicOn })}
            size={38}
            className={musicOn ? 'text-ink-2' : 'text-ink-3'}
          />
          <label className="relative mx-auto flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-[600]">
            <Icon name="calendar" size={16} />
            {date === today() ? 'Today' : fmtLong(date)}
            <Icon name="down" size={14} />
            <input
              type="date"
              value={date}
              min={minDate}
              max={today()}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Which day is this letter about?"
            />
          </label>
          <Button variant="seal" size="sm" disabled={!hasContent || busy} onClick={sealIt} className="px-4">
            Seal
          </Button>
        </div>

        {/* Scroll body */}
        <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-40" onClick={() => setSelected(null)}>
          {/* meta chips */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-3 pt-1">
            <MetaChip onClick={() => setSheet('category')}>
              <CategoryStamp cat={cat} size={18} />
              <span>{cat.name}</span>
            </MetaChip>
            <MetaChip onClick={() => setSheet('mood')}>
              {m ? <MoodMark mood={m.id} size={20} /> : <Icon name="heartline" size={17} className="text-ink-3" />}
              <span>{m ? m.name : 'Mood'}</span>
            </MetaChip>
            <MetaChip onClick={() => setSheet('style')}>
              <span className={`paper-${paper} h-[18px] w-[18px] rounded-[5px] border border-line`} />
              <span>Paper & wax</span>
            </MetaChip>
          </motion.div>

          {/* The page */}
          <motion.div
            ref={pageRef}
            layout
            initial={{ opacity: 0, y: 30, rotate: -1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ ...spring, delay: 0.08 }}
            className={`paper-${paper} relative min-h-[62dvh] rounded-[6px] px-5 pb-8 pt-5 shadow-[var(--shadow-lift)]`}
            style={{ color: 'var(--page-ink)' }}
          >
            <div className="t-label" style={{ color: 'var(--page-ink-2)' }}>
              Dear {year},
            </div>
            <textarea
              value={title}
              onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))}
              placeholder="Name this day"
              rows={1}
              className="autogrow t-display mt-2 w-full resize-none overflow-hidden bg-transparent text-[40px] leading-[0.98] outline-none placeholder:opacity-25"
              style={{ color: 'var(--page-ink)' }}
            />

            {photos.length > 0 && (
              <div className="no-scrollbar -mx-5 mt-3 flex gap-3 overflow-x-auto px-5 py-3">
                <AnimatePresence initial={false}>
                  {photos.map((p, i) => (
                    <DraftPolaroid key={p.id} photo={p} tilt={i % 2 ? 3 : -3} onRemove={() => setPhotos((l) => l.filter((x) => x.id !== p.id))} />
                  ))}
                </AnimatePresence>
              </div>
            )}

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={placeholder}
              className="autogrow t-serif mt-3 min-h-[160px] w-full resize-none overflow-hidden bg-transparent text-[18.5px] leading-[1.62] outline-none placeholder:italic placeholder:opacity-40"
              style={{ color: 'var(--page-ink)' }}
            />

            <AnimatePresence>
              {audio && (
                <motion.div key="audio" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="mt-3 flex items-center gap-3 rounded-2xl p-3" style={{ background: 'rgba(0,0,0,.04)' }}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-seal text-white">
                    <Icon name="wave" size={18} />
                  </span>
                  <Waveform peaks={audio.peaks} color="var(--page-ink)" progress={1} height={28} />
                  <button onClick={() => setAudio(undefined)} className="opacity-50" aria-label="Remove voice note">
                    <Icon name="trash" size={18} />
                  </button>
                </motion.div>
              )}
              {music && (
                <motion.div key="music" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="mt-3" onClickCapture={(e) => (e.stopPropagation(), e.preventDefault(), setSheet('music'))}>
                  <MusicCard music={music} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5 grid grid-cols-2 gap-3" style={{ color: 'var(--page-ink-2)' }}>
              <label className="flex items-center gap-1.5 border-b border-current/15 pb-1">
                <Icon name="people" size={16} className="shrink-0 opacity-60" />
                <input value={people} onChange={(e) => setPeople(e.target.value)} placeholder="with…" className="t-hand w-full bg-transparent text-[21px] outline-none placeholder:opacity-50" />
              </label>
              <label className="flex items-center gap-1.5 border-b border-current/15 pb-1">
                <Icon name="pin" size={16} className="shrink-0 opacity-60" />
                <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="at…" className="t-hand w-full bg-transparent text-[21px] outline-none placeholder:opacity-50" />
              </label>
            </div>

            {stickers.map((s) => (
              <EditableSticker
                key={s.id}
                s={s}
                pageRef={pageRef}
                selected={selected === s.id}
                onSelect={() => setSelected(s.id)}
                onChange={(patch) => setStickers((l) => l.map((x) => (x.id === s.id ? { ...x, ...patch } : x)))}
                onRemove={() => {
                  setStickers((l) => l.filter((x) => x.id !== s.id))
                  setSelected(null)
                }}
              />
            ))}
          </motion.div>

          <p className="t-serif mx-auto mt-6 max-w-[300px] text-center text-[14px] italic text-ink-3">
            Once sealed, this letter stays closed until 1 January {year + 1}.
          </p>
        </div>

        {/* Toolbar */}
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ ...spring, delay: 0.2 }}
          className="safe-bottom absolute inset-x-0 bottom-0 px-3"
        >
          <div className="flex items-center justify-between rounded-[24px] border border-line bg-card/95 px-1.5 py-1.5 shadow-[0_18px_40px_-18px_rgba(40,25,10,.45)] backdrop-blur-xl">
            <Tool icon="gallery" label="Photos" onClick={() => galleryRef.current?.click()} badge={photos.length || undefined} />
            <Tool icon="photo" label="Camera" onClick={() => cameraRef.current?.click()} />
            <Tool icon="mic" label="Voice" onClick={() => setSheet('record')} badge={audio ? 1 : undefined} />
            <Tool icon="dictate" label="Speak" onClick={() => setSheet('dictate')} />
            <Tool icon="music" label="Song" onClick={() => setSheet('music')} badge={music ? 1 : undefined} />
            <Tool icon="sticker" label="Sticker" onClick={() => setSheet('sticker')} badge={stickers.length || undefined} />
          </div>
        </motion.div>

        <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => (void addPhotos(e.target.files), (e.target.value = ''))} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (void addPhotos(e.target.files), (e.target.value = ''))} />
      </div>

      <RecordSheet open={sheet === 'record'} onClose={() => setSheet(null)} onDone={setAudio} />
      <DictateSheet open={sheet === 'dictate'} onClose={() => setSheet(null)} onDone={(t) => setBody((b) => (b ? `${b.trimEnd()} ${t}` : t))} />
      <MusicSheet open={sheet === 'music'} onClose={() => setSheet(null)} value={music} onDone={setMusic} />
      <StickerSheet open={sheet === 'sticker'} onClose={() => setSheet(null)} onPick={addSticker} progress={progress} />
      <CategorySheet open={sheet === 'category'} onClose={() => setSheet(null)} cats={cats} value={cat.id} onPick={setCategoryId} />
      <MoodSheet open={sheet === 'mood'} onClose={() => setSheet(null)} value={mood} onPick={setMood} />
      <StyleSheet open={sheet === 'style'} onClose={() => setSheet(null)} paper={paper} seal={seal} onPaper={setPaper} onSeal={setSeal} progress={progress} />
      <Sheet open={sheet === 'discard'} onClose={() => setSheet(null)} title="Leave this letter?">
        <p className="t-serif -mt-1 text-[16px] italic text-ink-3">Nothing has been sealed yet. If you leave now, this page goes in the bin.</p>
        <div className="mt-6 flex gap-3 pb-4">
          <Button variant="ghost" className="flex-1" onClick={() => setSheet(null)}>
            Keep writing
          </Button>
          <Button variant="ink" className="flex-1" onClick={onClose}>
            Discard
          </Button>
        </div>
      </Sheet>
    </motion.div>
  )
}

function MetaChip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      transition={spring}
      onClick={(e) => {
        e.stopPropagation()
        haptic.tick()
        onClick()
      }}
      className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-card pl-2 pr-3.5 text-[13.5px] font-[580]"
    >
      {children}
      <Icon name="down" size={13} className="-ml-0.5 text-ink-3" />
    </motion.button>
  )
}

function Tool({ icon, label, onClick, badge }: { icon: string; label: string; onClick: () => void; badge?: number }) {
  return (
    <motion.button
      whileTap={{ scale: 0.86 }}
      transition={spring}
      onClick={() => {
        haptic.tap()
        onClick()
      }}
      className="relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-ink-2 active:bg-ink/5"
    >
      <Icon name={icon} size={22} />
      <span className="text-[10.5px] font-[580]">{label}</span>
      <AnimatePresence>
        {badge !== undefined && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={spring}
            className="absolute right-[18%] top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-seal px-1 text-[10px] font-[700] text-white"
          >
            {badge}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

function DraftPolaroid({ photo, tilt, onRemove }: { photo: DraftPhoto; tilt: number; onRemove: () => void }) {
  const url = useObjectUrl(photo.blob)
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.6, rotate: tilt * 4, y: 30 }}
      animate={{ opacity: 1, scale: 1, rotate: tilt, y: 0 }}
      exit={{ opacity: 0, scale: 0.5, y: 20 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className="relative shrink-0 bg-[#fffdf8] p-2 pb-7 shadow-[0_10px_20px_-10px_rgba(50,30,10,.5)]"
    >
      {url && <img src={url} alt="" className="h-36 w-32 object-cover" />}
      <button
        onClick={onRemove}
        className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-paper shadow"
        aria-label="Remove photo"
      >
        <Icon name="close" size={14} stroke={2.2} />
      </button>
    </motion.div>
  )
}

function EditableSticker({
  s,
  pageRef,
  selected,
  onSelect,
  onChange,
  onRemove,
}: {
  s: PlacedSticker
  pageRef: React.RefObject<HTMLDivElement | null>
  selected: boolean
  onSelect: () => void
  onChange: (p: Partial<PlacedSticker>) => void
  onRemove: () => void
}) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const ref = useRef<HTMLDivElement>(null)
  return (
    <motion.div
      ref={ref}
      drag
      dragMomentum={false}
      dragConstraints={pageRef}
      dragElastic={0.1}
      onDragStart={() => {
        haptic.tick()
        onSelect()
      }}
      onDragEnd={() => {
        const page = pageRef.current?.getBoundingClientRect()
        const el = ref.current?.getBoundingClientRect()
        if (!page || !el) return
        onChange({
          x: Math.min(1, Math.max(0, (el.left + el.width / 2 - page.left) / page.width)),
          y: Math.min(1, Math.max(0, (el.top + el.height / 2 - page.top) / page.height)),
        })
        x.set(0)
        y.set(0)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      className="absolute z-10 cursor-grab touch-none active:cursor-grabbing"
      style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, x, y, translateX: '-50%', translateY: '-50%' }}
    >
      <motion.div
        initial={{ scale: 0, rotate: s.r - 40 }}
        animate={{ scale: s.s, rotate: s.r }}
        whileDrag={{ scale: s.s * 1.12 }}
        transition={{ type: 'spring', stiffness: 320, damping: 15 }}
        className={`rounded-xl ${selected ? 'outline-2 outline-offset-2 outline-dashed outline-seal/70' : ''}`}
      >
        <Sticker kind={s.kind} size={78} />
      </motion.div>
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.9 }}
            transition={{ duration: 0.2, ease: easeOut }}
            className="absolute left-1/2 top-full mt-2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-ink p-1 text-paper shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <MiniBtn icon="replay" label="Rotate" onClick={() => onChange({ r: s.r + 20 })} />
            <MiniBtn icon="plus" label="Bigger" onClick={() => onChange({ s: Math.min(1.8, s.s + 0.2) })} />
            <MiniBtn icon="down" label="Smaller" onClick={() => onChange({ s: Math.max(0.5, s.s - 0.2) })} />
            <MiniBtn icon="trash" label="Remove" onClick={onRemove} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function MiniBtn({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        haptic.tick()
        onClick()
      }}
      className="flex h-8 w-8 items-center justify-center rounded-full active:bg-white/15"
    >
      <Icon name={icon} size={16} stroke={2} />
    </button>
  )
}

