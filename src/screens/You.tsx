import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { applyTimeTravel, useSettings, useUI, type ThemePref } from '../lib/store'
import { exportBackup, importBackup, useCategories, useProgress } from '../lib/data'
import { MILESTONES, PAPERS, SEALS, STICKER_PACKS } from '../lib/catalog'
import { isNative, saveBackupFile, scheduleNudge } from '../lib/native'
import { Button, Label, Rise, Sheet, Toggle, easeOut } from '../components/ui'
import { Icon } from '../components/art/Icon'
import { WaxSeal } from '../components/art/Seal'
import { Sticker } from '../components/art/Stickers'
import { CategoryStamp } from '../components/bits'
import { now } from '../lib/time'

export function You() {
  const s = useSettings()
  const say = useUI((u) => u.say)
  const bump = useUI((u) => u.bump)
  const progress = useProgress()
  const cats = useCategories()
  const fileRef = useRef<HTMLInputElement>(null)
  const [editName, setEditName] = useState(false)
  const [reset, setReset] = useState(false)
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

      {/* milestones */}
      <Rise i={2} delay={0.1} className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="t-display text-[34px]">Collection</h2>
          <span className="text-[12.5px] font-[560] text-ink-3">unlocked by writing</span>
        </div>
        <div className="relative mt-4 pl-5">
          <div className="absolute bottom-3 left-[7px] top-3 w-[2px] rounded-full bg-ink/10" />
          {MILESTONES.map((m, i) => {
            const ok = progress.total >= m.at
            const pack = STICKER_PACKS.find((p) => p.unlockAt === m.at)
            const paper = PAPERS.find((p) => p.unlockAt === m.at)
            const seal = SEALS.find((p) => p.unlockAt === m.at)
            return (
              <motion.div
                key={m.at}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="relative mb-3 flex items-center gap-3"
              >
                <span
                  className={`absolute -left-5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${ok ? 'border-seal bg-seal' : 'border-ink/20 bg-paper'}`}
                >
                  {ok && <Icon name="check" size={10} stroke={3} className="text-white" />}
                </span>
                <div className={`card flex flex-1 items-center gap-3 p-3 ${ok ? '' : 'opacity-60'}`}>
                  <div className="flex h-12 w-14 shrink-0 items-center justify-center" style={ok ? undefined : { filter: 'grayscale(1)' }}>
                    {pack ? (
                      <Sticker kind={pack.stickers[0]} size={44} />
                    ) : paper ? (
                      <div className={`paper-${paper.id} h-11 w-9 rounded-md border border-line`} />
                    ) : seal ? (
                      <WaxSeal seal={seal.id} size={40} />
                    ) : (
                      <WaxSeal size={40} />
                    )}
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
        <p className="t-serif mt-1 text-[14px] italic text-ink-3">Peek keys: one to start, one every 10 letters, one every 7-day streak.</p>
      </Rise>

      {/* categories */}
      <Rise i={3} delay={0.1} className="mt-10">
        <h2 className="t-display text-[34px]">Your categories</h2>
        <div className="mt-3 overflow-hidden rounded-[22px] border border-line bg-card">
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
        <p className="mt-2 text-[12.5px] text-ink-3">Add new categories from the composer when you write.</p>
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
          <Row icon="clock" title="Time travel" sub={`Pretend it’s 1 Jan ${new Date().getFullYear() + 1}`}>
            <Toggle
              on={s.timeTravel}
              onChange={(v) => {
                applyTimeTravel(v)
                s.set({ timeTravel: v })
                bump()
              }}
            />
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
          <Row icon="trash" title="Erase everything" sub="Deletes every letter on this device">
            <Button size="sm" variant="ghost" onClick={() => setReset(true)}>
              Erase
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

      <Sheet open={editName} onClose={() => setEditName(false)} title="Your name">
        <NameForm onDone={() => setEditName(false)} />
      </Sheet>
      <Sheet open={reset} onClose={() => setReset(false)} title="Erase everything?">
        <p className="t-serif -mt-1 text-[16px] italic text-ink-3">Every letter, photo and voice note on this device will be deleted. This can’t be undone — export a backup first if you might want them.</p>
        <div className="mt-6 flex gap-3 pb-4">
          <Button variant="ghost" className="flex-1" onClick={() => setReset(false)}>
            Cancel
          </Button>
          <Button
            variant="seal"
            className="flex-1"
            onClick={async () => {
              await db.transaction('rw', db.memories, db.media, db.capsules, async () => {
                await db.memories.clear()
                await db.media.clear()
                await db.capsules.clear()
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
