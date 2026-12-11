import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { useSettings, useUI, type ThemePref } from '../lib/store'
import { exportBackup, importBackup, useCategories, useMoods, useProgress } from '../lib/data'
import { MILESTONES, PAPERS, SEALS, STICKER_PACKS, nextMilestone } from '../lib/catalog'
import { haptic, isNative, openExternal, saveBackupFile, scheduleNudge } from '../lib/native'
import { DELETE_DATA_URL, PRIVACY_URL } from '../lib/links'
import { Button, Label, Rise, Sheet, Toggle, easeOut } from '../components/ui'
import { Icon } from '../components/art/Icon'
import { WaxSeal } from '../components/art/Seal'
import { Sticker } from '../components/art/Stickers'
import { CategoryStamp, MoodMark } from '../components/bits'
import { now } from '../lib/time'

export function You() {
  const s = useSettings()
  const say = useUI((u) => u.say)
  const progress = useProgress()
  const cats = useCategories()
  const fileRef = useRef<HTMLInputElement>(null)
  const [editName, setEditName] = useState(false)
  const [reset, setReset] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [list, setList] = useState<null | 'collection' | 'categories' | 'moods'>(null)
  const openList = (which: 'collection' | 'categories' | 'moods') => {
    haptic.tap()
    setList(which)
  }
  const totals = useLiveQuery(async () => {
    const all = await db.memories.filter((m) => !m.isDemo).toArray()
    return {
      photos: all.reduce((n, m) => n + m.photoIds.length, 0),
      voice: all.filter((m) => m.audioId).length,
      songs: all.filter((m) => m.music).length,
    }
  }, [])
  const catCounts = useLiveQuery(async () => {
    const all = await db.memories.filter((m) => !m.isDemo).toArray()
    const map: Record<string, number> = {}
    for (const m of all) map[m.categoryId] = (map[m.categoryId] ?? 0) + 1
    return map
  }, []) ?? {}
  const moods = useMoods()
  const moodCounts = useLiveQuery(async () => {
    const all = await db.memories.filter((m) => !m.isDemo).toArray()
    const map: Record<string, number> = {}
    for (const m of all) if (m.mood) map[m.mood] = (map[m.mood] ?? 0) + 1
    return map
  }, []) ?? {}

  const unlocked = MILESTONES.filter((m) => progress.total >= m.at).length
  const next = nextMilestone(progress.total)
  const toNext = next ? progress.total / next.at : 1
  const most = <T extends { id: string }>(items: T[], counts: Record<string, number>) =>
    items.reduce<T | undefined>((best, x) => ((counts[x.id] ?? 0) > (best ? counts[best.id] ?? 0 : 0) ? x : best), undefined)
  const topCat = most(cats, catCounts)
  const topMood = most(moods, moodCounts)

  return (
    <div className="safe-top px-5">
      <div className="pt-2">
        <Label>Your corner</Label>
        <button onClick={() => setEditName(true)} className="mt-2 flex items-baseline gap-2 text-left">
          <h1 className="t-display text-[64px] leading-[0.9]">{s.name || 'You'}</h1>
          <Icon name="pencil" size={18} className="text-ink-3" />
        </button>
        <p className="t-serif mt-1 text-[16px] italic text-ink-3">writing to {now().getFullYear()} since you first opened this.</p>
      </div>

      {/* stats */}
      <Rise i={1} delay={0.1} className="mt-7 grid grid-cols-3 gap-2.5">
        {[
          ['Letters', progress.total, 'envelope'],
          ['Streak', progress.streak, 'drop'],
          ['Best run', progress.best, 'spark'],
          ['Photos', totals?.photos ?? 0, 'gallery'],
          ['Voice notes', totals?.voice ?? 0, 'wave'],
          ['Peek keys', progress.keys, 'key'],
        ].map(([label, v, icon], i) => (
          <motion.div
            key={label as string}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.04, duration: 0.5, ease: easeOut }}
            className="card p-3.5"
          >
            <Icon name={icon as string} size={18} className={icon === 'key' ? 'text-marigold' : 'text-seal'} />
            <div className="t-display mt-2 text-[34px] leading-none">{v as number}</div>
            <div className="mt-1 text-[11.5px] font-[560] text-ink-3">{label}</div>
          </motion.div>
        ))}
      </Rise>

      {/* collection: a summary here, the whole path in a sheet */}
      <Rise i={2} delay={0.1} className="mt-10">
        <SectionHead title="Collection" onAll={() => openList('collection')} />
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => openList('collection')} className="card mt-3 block w-full p-4 text-left">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="t-display text-[32px] leading-none">
                {unlocked}
                <span className="text-[18px] text-ink-3"> of {MILESTONES.length}</span>
              </div>
              <div className="mt-1 text-[12.5px] text-ink-3">unlocked by writing</div>
            </div>
            <div className="text-right">
              {next ? (
                <>
                  <div className="text-[13.5px] font-[620]">Next: {next.title}</div>
                  <div className="text-[12px] text-ink-3">
                    {next.at - progress.total} more letter{next.at - progress.total === 1 ? '' : 's'}
                  </div>
                </>
              ) : (
                <div className="text-[13.5px] font-[620]">Everything unlocked</div>
              )}
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
            <div className="h-full rounded-full bg-seal" style={{ width: `${Math.round(toNext * 100)}%` }} />
          </div>
          <div className="mt-4 flex items-center justify-between">
            {MILESTONES.map((m) => (
              <div
                key={m.at}
                className="flex h-11 w-10 items-center justify-center"
                style={progress.total >= m.at ? undefined : { filter: 'grayscale(1)', opacity: 0.4 }}
              >
                <RewardArt at={m.at} size={36} />
              </div>
            ))}
          </div>
        </motion.button>
      </Rise>

      {/* categories */}
      <Rise i={3} delay={0.1} className="mt-10">
        <SectionHead title="Your categories" onAll={() => openList('categories')} />
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => openList('categories')} className="card mt-3 block w-full p-4 text-left">
          <div className="flex items-center gap-2">
            {cats.slice(0, 7).map((c) => (
              <CategoryStamp key={c.id} cat={c} size={26} />
            ))}
            {cats.length > 7 && <span className="ml-1 text-[13px] font-[620] text-ink-3">+{cats.length - 7}</span>}
          </div>
          <div className="mt-3 text-[13.5px] text-ink-3">
            {cats.length} kinds of story
            {topCat && (
              <>
                {' · most written: '}
                <span className="font-[620] text-ink">{topCat.name}</span>
              </>
            )}
          </div>
        </motion.button>
      </Rise>

      {/* moods */}
      <Rise i={4} delay={0.1} className="mt-10">
        <SectionHead title="Your moods" onAll={() => openList('moods')} />
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => openList('moods')} className="card mt-3 block w-full p-4 text-left">
          <div className="flex items-center gap-2">
            {moods.slice(0, 8).map((m) => (
              <MoodMark key={m.id} mood={m.id} size={28} />
            ))}
            {moods.length > 8 && <span className="ml-1 text-[13px] font-[620] text-ink-3">+{moods.length - 8}</span>}
          </div>
          <div className="mt-3 text-[13.5px] text-ink-3">
            {moods.length} moods
            {topMood && (
              <>
                {' · most felt: '}
                <span className="font-[620] text-ink">{topMood.name}</span>
              </>
            )}
          </div>
        </motion.button>
      </Rise>

      {/* settings */}
      <Rise i={4} delay={0.1} className="mt-10">
        <h2 className="t-display text-[34px]">Settings</h2>
        <div className="mt-3 overflow-hidden rounded-[22px] border border-line bg-card">
          <Row icon="palette" title="Appearance">
            <div className="flex rounded-full bg-paper-2 p-1">
              {(
                [
                  ['paper', 'sun'],
                  ['night', 'moon'],
                  ['auto', 'auto'],
                ] as [ThemePref, string][]
              ).map(([t, icon]) => (
                <button
                  key={t}
                  onClick={() => s.set({ theme: t })}
                  className={`relative flex h-8 w-10 items-center justify-center rounded-full ${s.theme === t ? 'text-paper' : 'text-ink-3'}`}
                  aria-label={t}
                >
                  {s.theme === t && <motion.span layoutId="theme-pill" className="absolute inset-0 rounded-full bg-ink" />}
                  <Icon name={icon} size={17} className="relative" />
                </button>
              ))}
            </div>
          </Row>
          <Row icon="music" title="Music & sounds" sub="Soft piano, composed live on your phone">
            <Toggle on={s.music} onChange={(v) => s.set({ music: v })} />
          </Row>
          <Row icon="bell" title="Evening nudge" sub={isNative ? `Every day at ${s.reminderTime}` : 'Available in the Android app'}>
            <div className="flex items-center gap-2">
              {s.reminderOn && (
                <input
                  type="time"
                  value={s.reminderTime}
                  onChange={async (e) => {
                    s.set({ reminderTime: e.target.value })
                    await scheduleNudge(true, e.target.value)
                  }}
                  className="rounded-lg bg-paper-2 px-2 py-1 text-[13px]"
                />
              )}
              <Toggle
                on={s.reminderOn}
                onChange={async (v) => {
                  const ok = await scheduleNudge(v, s.reminderTime)
                  s.set({ reminderOn: v && ok })
                  if (v && !ok && isNative) say('Notifications are turned off for Dear Year')
                }}
              />
            </div>
          </Row>
          <Row icon="download" title="Export backup" sub="A single file with every letter, photo and voice note">
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                say('Packing your letters…')
                const json = await exportBackup()
                const how = await saveBackupFile(`dear-year-backup-${new Date().toISOString().slice(0, 10)}.json`, json)
                say(how === 'shared' ? 'Backup ready to save' : 'Backup downloaded')
              }}
            >
              Export
            </Button>
          </Row>
          <Row icon="upload" title="Restore backup" sub="Merges letters from a backup file">
            <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>
              Import
            </Button>
          </Row>
          <Row icon="trash" title="Erase everything" sub="Deletes every letter, and the categories and moods you made">
            <Button size="sm" variant="ghost" onClick={() => setReset(true)}>
              Erase
            </Button>
          </Row>
          <Row icon="lock" title="Privacy policy" sub="Nothing you write leaves this phone">
            <Button size="sm" variant="ghost" onClick={() => setPrivacy(true)}>
              Read
            </Button>
          </Row>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              const n = await importBackup(await f.text())
              say(`Restored ${n} ${n === 1 ? 'letter' : 'letters'}`)
            } catch {
              say('That file isn’t a Dear Year backup')
            }
          }}
        />
      </Rise>

      <Rise i={5} delay={0.1} className="mb-6 mt-10 flex flex-col items-center text-center">
        <WaxSeal size={46} />
        <div className="t-display mt-3 text-[26px]">Dear Year</div>
        <p className="mt-1 max-w-[290px] text-[12.5px] leading-relaxed text-ink-3">
          Version 1.0 · Everything lives on this device. No accounts, no servers, no analytics. Your letters are yours.
        </p>
      </Rise>

      <Sheet open={list === 'collection'} onClose={() => setList(null)} title="Collection">
        <p className="t-serif -mt-1 mb-4 text-[15px] italic text-ink-3">Unlocked by writing. Peek keys: one to start, one every 10 letters, one every 7-day streak.</p>
        <MilestonePath total={progress.total} />
      </Sheet>
      <Sheet open={list === 'categories'} onClose={() => setList(null)} title="Your categories">
        <div className="overflow-hidden rounded-[22px] border border-line bg-card">
          {cats.map((c, i) => (
            <div key={c.id} className={`flex items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}>
              <CategoryStamp cat={c} size={24} />
              <span className="flex-1 text-[15px] font-[560]">{c.name}</span>
              <span className="tabular text-[13px] text-ink-3">{catCounts[c.id] ?? 0}</span>
              {!c.builtIn && (
                <button
                  className="text-ink-3"
                  aria-label={`Delete ${c.name}`}
                  onClick={async () => {
                    if (catCounts[c.id]) return say('Move or delete its letters first')
                    await db.categories.delete(c.id)
                    say(`Removed “${c.name}”`)
                  }}
                >
                  <Icon name="trash" size={17} />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 pb-2 text-[12.5px] text-ink-3">Add new categories from the composer when you write.</p>
      </Sheet>
      <Sheet open={list === 'moods'} onClose={() => setList(null)} title="Your moods">
        <div className="overflow-hidden rounded-[22px] border border-line bg-card">
          {moods.map((m, i) => (
            <div key={m.id} className={`flex items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}>
              <MoodMark mood={m.id} size={24} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-[560]">{m.name}</span>
                {m.line && <span className="t-serif block text-[14px] italic leading-snug text-ink-3">{m.line}</span>}
              </span>
              <span className="tabular text-[13px] text-ink-3">{moodCounts[m.id] ?? 0}</span>
              {m.custom && (
                <button
                  className="text-ink-3"
                  aria-label={`Delete ${m.name}`}
                  onClick={async () => {
                    if (moodCounts[m.id]) return say('Change the mood of its letters first')
                    await db.moods.delete(m.id)
                    say(`Removed “${m.name}”`)
                  }}
                >
                  <Icon name="trash" size={17} />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 pb-2 text-[12.5px] text-ink-3">Make your own mood from “How did it feel?” when you write.</p>
      </Sheet>
      <Sheet open={privacy} onClose={() => setPrivacy(false)} title="Privacy policy" tall>
        <PrivacyPolicy />
      </Sheet>
      <Sheet open={editName} onClose={() => setEditName(false)} title="Your name">
        <NameForm onDone={() => setEditName(false)} />
      </Sheet>
      <Sheet open={reset} onClose={() => setReset(false)} title="Erase everything?">
        <p className="t-serif -mt-1 text-[16px] italic text-ink-3">Every letter, photo and voice note on this device will be deleted, along with the categories and moods you made. This can’t be undone — export a backup first if you might want them.</p>
        <div className="mt-6 flex gap-3 pb-4">
          <Button variant="ghost" className="flex-1" onClick={() => setReset(false)}>
            Cancel
          </Button>
          <Button
            variant="seal"
            className="flex-1"
            onClick={async () => {
              await db.transaction('rw', [db.memories, db.media, db.capsules, db.moods, db.categories], async () => {
                await db.memories.clear()
                await db.media.clear()
                await db.capsules.clear()
                await db.moods.clear()
                await db.categories.filter((c) => !c.builtIn).delete()
              })
              s.set({ keysUsed: 0 })
              setReset(false)
              say('All letters erased')
            }}
          >
            Erase all
          </Button>
        </div>
      </Sheet>
    </div>
  )
}

function SectionHead({ title, onAll }: { title: string; onAll: () => void }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="t-display text-[34px]">{title}</h2>
      <button onClick={onAll} className="flex items-center gap-0.5 py-1 pl-3 text-[13px] font-[620] text-seal">
        View all
        <Icon name="next" size={14} stroke={2.2} />
      </button>
    </div>
  )
}

/** The picture for a milestone's reward: its sticker pack, paper or wax. `size` is the box it fits in. */
function RewardArt({ at, size }: { at: number; size: number }) {
  const pack = STICKER_PACKS.find((p) => p.unlockAt === at)
  const paper = PAPERS.find((p) => p.unlockAt === at)
  const seal = SEALS.find((p) => p.unlockAt === at)
  if (pack) return <Sticker kind={pack.stickers[0]} size={size} />
  if (paper) return <div className={`paper-${paper.id} rounded-md border border-line`} style={{ width: size * 0.8, height: size }} />
  return <WaxSeal seal={seal?.id} size={size * 0.9} />
}

function MilestonePath({ total }: { total: number }) {
  return (
    <div className="relative pb-2 pl-5">
      <div className="absolute bottom-5 left-[7px] top-3 w-[2px] rounded-full bg-ink/10" />
      {MILESTONES.map((m, i) => {
        const ok = total >= m.at
        return (
          <motion.div
            key={m.at}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.04 }}
            className="relative mb-3 flex items-center gap-3"
          >
            <span
              className={`absolute -left-5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${ok ? 'border-seal bg-seal' : 'border-ink/20 bg-paper'}`}
            >
              {ok && <Icon name="check" size={10} stroke={3} className="text-white" />}
            </span>
            <div className={`card flex flex-1 items-center gap-3 p-3 ${ok ? '' : 'opacity-60'}`}>
              <div className="flex h-12 w-14 shrink-0 items-center justify-center" style={ok ? undefined : { filter: 'grayscale(1)' }}>
                <RewardArt at={m.at} size={44} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-[620]">{m.title}</div>
                <div className="text-[12.5px] leading-snug text-ink-3">{m.reward}</div>
              </div>
              <div className="text-right">
                <div className="t-display text-[24px] leading-none">{m.at}</div>
                <div className="text-[10px] font-[600] uppercase tracking-wider text-ink-3">{ok ? 'done' : 'letters'}</div>
              </div>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

function Row({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0">
      <Icon name={icon} size={20} className="shrink-0 text-ink-2" />
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-[580]">{title}</div>
        {sub && <div className="text-[12.5px] leading-snug text-ink-3">{sub}</div>}
      </div>
      {children}
    </div>
  )
}

/** The privacy policy, in the app as Google Play requires. Keep it in step with docs/privacy.html. */
function PrivacyPolicy() {
  const h = 't-display mt-6 text-[24px] leading-tight'
  const p = 't-serif mt-1.5 text-[16px] leading-relaxed text-ink-2'
  return (
    <div className="pb-6">
      <p className="t-serif text-[17px] italic text-ink-3">Dear Year – Time Capsule Diary keeps everything you write on your phone. We never see it.</p>
      <p className="mt-1 text-[12px] text-ink-3">Last updated 6 December 2026</p>

      <h3 className={h}>We collect nothing</h3>
      <p className={p}>No account, no sign-in, no servers, no ads, no analytics, no crash reporting. The developer cannot see, read, share or recover anything you write.</p>

      <h3 className={h}>What stays on your phone</h3>
      <p className={p}>
        Your letters, photos, voice notes, moods, categories and settings are stored only in the app’s private storage on this device. They are not uploaded to any cloud, including Google Drive backup. A backup file is made only when you tap Export backup, and you choose where it goes.
      </p>

      <h3 className={h}>Permissions</h3>
      <p className={p}>
        <b>Microphone</b> for voice notes and speech-to-text. <b>Camera</b> to take a photo for a letter. <b>Notifications</b> for the optional evening reminder. <b>Internet</b> only to fetch the title and thumbnail of a YouTube link you add. Each is asked only when you first use it.
      </p>

      <h3 className={h}>What can leave your phone</h3>
      <p className={p}>
        <b>YouTube links:</b> the video’s address is sent to YouTube to get its title and thumbnail (Google’s privacy policy applies). <b>Speech-to-text:</b> your phone’s speech recognition service (usually Google’s) turns your words into text and may process the audio online, depending on your phone’s settings. Dear Year only receives the text. Voice notes are never sent anywhere.
      </p>

      <h3 className={h}>Deleting your data</h3>
      <p className={p}>
        Delete a letter from the letter itself, delete everything with You → Erase everything, or uninstall the app. We keep no copy, so nothing stays behind.
      </p>

      <h3 className={h}>Children</h3>
      <p className={p}>Dear Year is not designed for children under 13 and does not knowingly collect information from anyone.</p>

      <div className="mt-7 flex flex-col gap-2.5">
        <Button icon="link" onClick={() => openExternal(PRIVACY_URL)}>
          Read the full policy online
        </Button>
        <Button variant="ghost" onClick={() => openExternal(DELETE_DATA_URL)}>
          How to delete your data
        </Button>
      </div>
    </div>
  )
}

function NameForm({ onDone }: { onDone: () => void }) {
  const name = useSettings((s) => s.name)
  const set = useSettings((s) => s.set)
  const [v, setV] = useState(name)
  return (
    <div className="pb-4">
      <input
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        className="t-display w-full border-b-2 border-ink/15 bg-transparent pb-2 text-[40px] outline-none focus:border-seal"
      />
      <Button
        className="mt-6 w-full"
        disabled={!v.trim()}
        onClick={() => {
          set({ name: v.trim() })
          onDone()
        }}
      >
        Save
      </Button>
    </div>
  )
}
