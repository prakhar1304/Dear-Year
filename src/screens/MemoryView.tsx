import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useUI } from '../lib/store'
import { deleteMemory, fallbackCat, useCatMap, useMemory } from '../lib/data'
import type { Memory } from '../lib/db'
import { MemoryPage } from '../components/MemoryPage'
import { Button, IconButton, Sheet } from '../components/ui'
import { Icon } from '../components/art/Icon'
import { fmtLong } from '../lib/time'
import { useBack } from '../lib/back'
import { seasonForMonth, useScene } from '../lib/music'

export function MemoryView() {
  const id = useUI((s) => s.viewing)
  const set = useUI((s) => s.setViewing)
  const m = useMemory(id)
  return <AnimatePresence>{id && m && <View key={id} m={m} onClose={() => set(null)} />}</AnimatePresence>
}

function View({ m, onClose }: { m: Memory; onClose: () => void }) {
  const cats = useCatMap()
  const say = useUI((s) => s.say)
  const [confirm, setConfirm] = useState(false)
  const cat = cats.get(m.categoryId) ?? fallbackCat
  useBack(true, onClose)
  useScene(seasonForMonth(Number(m.date.slice(5, 7)) - 1))
  return (
    <motion.div
      className="fixed inset-0 z-[66] flex justify-center bg-paper-2"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      <div className="no-scrollbar relative h-dvh w-full max-w-[460px] overflow-y-auto">
        <div className="safe-top sticky top-0 z-10 flex items-center justify-between bg-gradient-to-b from-paper-2 via-paper-2/90 to-transparent px-3 pb-6">
          <IconButton icon="back" label="Back" onClick={onClose} />
          <div className="text-center">
            <div className="t-label text-ink-3">{m.openedEarly ? 'Opened early' : `From ${m.year}`}</div>
            <div className="text-[13.5px] font-[600]">{fmtLong(m.date)}</div>
          </div>
          <IconButton icon="trash" label="Delete" onClick={() => setConfirm(true)} className="text-ink-3" />
        </div>
        <motion.div
          className="px-4 pb-24"
          initial={{ y: 60, rotate: 2, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 160, damping: 20 }}
        >
          <MemoryPage m={m} cat={cat} width={Math.min(window.innerWidth, 460) - 32} />
          {m.openedEarly && (
            <p className="mt-6 flex items-center justify-center gap-2 text-[13px] text-ink-3">
              <Icon name="key" size={15} className="text-marigold" /> You used a peek key on this one.
            </p>
          )}
        </motion.div>
      </div>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Delete this letter?">
        <p className="t-serif -mt-1 text-[16px] italic text-ink-3">It will be gone from your year for good — photos and voice note too.</p>
        <div className="mt-6 flex gap-3 pb-4">
          <Button variant="ghost" className="flex-1" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            variant="seal"
            className="flex-1"
            icon="trash"
            onClick={async () => {
              await deleteMemory(m.id)
              setConfirm(false)
              onClose()
              say('Letter deleted')
            }}
          >
            Delete
          </Button>
        </div>
      </Sheet>
    </motion.div>
  )
}
