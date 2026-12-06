import { AnimatePresence, motion, useDragControls, type HTMLMotionProps } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { Icon } from './art/Icon'
import { haptic } from '../lib/native'
import { useBack } from '../lib/back'

export const spring = { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.9 }
export const softSpring = { type: 'spring' as const, stiffness: 180, damping: 24 }
export const easeOut = [0.22, 1, 0.36, 1] as const

/* ───────────── Buttons ───────────── */

type BtnProps = HTMLMotionProps<'button'> & {
  variant?: 'ink' | 'seal' | 'ghost' | 'paper'
  size?: 'md' | 'lg' | 'sm'
  icon?: string
}

export function Button({ variant = 'ink', size = 'md', icon, children, className = '', onClick, ...rest }: BtnProps) {
  const v = {
    ink: 'bg-ink text-paper',
    seal: 'bg-seal text-[#fff7ee] shadow-[0_8px_20px_-8px_var(--seal)]',
    ghost: 'bg-transparent text-ink border border-line',
    paper: 'bg-card text-ink border border-line shadow-[var(--shadow-card)]',
  }[variant]
  const s = { sm: 'h-9 px-3.5 text-[13px] gap-1.5', md: 'h-12 px-5 text-[15px] gap-2', lg: 'h-14 px-6 text-[16px] gap-2.5' }[size]
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      transition={spring}
      className={`inline-flex items-center justify-center rounded-full font-[560] tracking-[-0.005em] disabled:opacity-35 ${v} ${s} ${className}`}
      onClick={(e) => {
        haptic.tap()
        onClick?.(e)
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 19} />}
      {children as ReactNode}
    </motion.button>
  )
}

export function IconButton({
  icon,
  label,
  onClick,
  className = '',
  size = 42,
  active,
}: {
  icon: string
  label: string
  onClick?: () => void
  className?: string
  size?: number
  active?: boolean
}) {
  return (
    <motion.button
      aria-label={label}
      whileTap={{ scale: 0.88 }}
      transition={spring}
      onClick={() => {
        haptic.tap()
        onClick?.()
      }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${active ? 'bg-ink text-paper' : /(^|\s)text-(?!\[\d)/.test(className) ? '' : 'text-ink'} ${className}`}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} size={size * 0.52} />
    </motion.button>
  )
}

/* ───────────── Chips ───────────── */

export function Chip({
  children,
  active,
  color,
  onClick,
  icon,
  className = '',
}: {
  children: ReactNode
  active?: boolean
  color?: string
  onClick?: () => void
  icon?: string
  className?: string
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      transition={spring}
      onClick={() => {
        haptic.tick()
        onClick?.()
      }}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-[520] transition-colors duration-300 ${
        active ? 'border-transparent text-[#fffaf2]' : 'border-line bg-card text-ink-2'
      } ${className}`}
      style={active ? { background: color ?? 'var(--ink)', color: color ? '#fffaf2' : 'var(--paper)' } : undefined}
    >
      {icon && <Icon name={icon} size={15} stroke={1.8} style={!active && color ? { color } : undefined} />}
      {children}
    </motion.button>
  )
}

export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`t-label text-ink-3 ${className}`}>{children}</div>
}

/* ───────────── Toggle ───────────── */

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => {
        haptic.tick()
        onChange(!on)
      }}
      className="relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300"
      style={{ background: on ? 'var(--seal)' : 'var(--paper-2)', boxShadow: 'inset 0 0 0 1px var(--line)' }}
    >
      <motion.span
        layout
        transition={spring}
        className="absolute top-[3px] block h-6 w-6 rounded-full bg-[#fffaf2] shadow-[0_1px_3px_rgba(0,0,0,.25)]"
        style={{ left: on ? 23 : 3 }}
      />
    </button>
  )
}

/* ───────────── Bottom sheet ───────────── */

export function Sheet({
  open,
  onClose,
  title,
  children,
  tall,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  tall?: boolean
}) {
  const controls = useDragControls()
  useBack(open, onClose)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center" initial="hide" animate="show" exit="hide">
          <motion.div
            className="absolute inset-0 bg-[#1a120a]/40 backdrop-blur-[2px]"
            variants={{ hide: { opacity: 0 }, show: { opacity: 1 } }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
          />
          <motion.div
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.9 }}
            onDragEnd={(_, i) => {
              if (i.offset.y > 110 || i.velocity.y > 600) onClose()
            }}
            variants={{ hide: { y: '105%' }, show: { y: 0 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className={`safe-bottom relative w-full max-w-[460px] rounded-t-[28px] bg-paper shadow-[0_-20px_60px_-20px_rgba(0,0,0,.4)] ${tall ? 'h-[88dvh]' : 'max-h-[88dvh]'} flex flex-col`}
          >
            <div className="flex cursor-grab touch-none justify-center pt-2.5 pb-1" onPointerDown={(e) => controls.start(e)}>
              <div className="h-1.5 w-10 rounded-full bg-ink/15" />
            </div>
            {title && (
              <div className="flex items-center justify-between px-5 pb-2 pt-1" onPointerDown={(e) => controls.start(e)}>
                <div className="t-display text-[30px]">{title}</div>
                <IconButton icon="close" label="Close" onClick={onClose} size={38} className="bg-paper-2" />
              </div>
            )}
            <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-4">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ───────────── Text reveal ───────────── */

export function RevealText({
  text,
  className = '',
  delay = 0,
  stagger = 0.035,
  as: Tag = 'span',
}: {
  text: string
  className?: string
  delay?: number
  stagger?: number
  as?: 'span' | 'div' | 'h1' | 'h2'
}) {
  const words = text.split(' ')
  let i = 0
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap" aria-hidden>
          {[...w].map((ch) => {
            const idx = i++
            return (
              <motion.span
                key={idx}
                className="inline-block"
                initial={{ y: '0.45em', opacity: 0, filter: 'blur(6px)' }}
                animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: delay + idx * stagger, duration: 0.7, ease: easeOut }}
              >
                {ch}
              </motion.span>
            )
          })}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </Tag>
  )
}

/** A single digit that rolls when it changes — used by countdowns. */
export function Roll({ value, className = '' }: { value: string; className?: string }) {
  return (
    <span className={`relative inline-flex overflow-hidden ${className}`} style={{ height: '1em', lineHeight: 1 }}>
      {[...value].map((ch, i) => (
        <span key={i} className="relative inline-block" style={{ width: ch === ':' ? '0.3em' : '0.56em' }}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={ch}
              className="absolute inset-0 text-center"
              initial={{ y: '-100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ duration: 0.45, ease: easeOut }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
          <span className="invisible">{ch}</span>
        </span>
      ))}
    </span>
  )
}

/** Fades + lifts children in, staggered by `i`. */
export function Rise({ i = 0, children, className = '', delay = 0 }: { i?: number; children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delay + i * 0.06, duration: 0.7, ease: easeOut }}
    >
      {children}
    </motion.div>
  )
}

export function Toast({ msg }: { msg: string | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex justify-center safe-top">
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ y: -40, opacity: 0, scale: 0.9 }}
            animate={{ y: 8, opacity: 1, scale: 1 }}
            exit={{ y: -30, opacity: 0, scale: 0.95 }}
            transition={spring}
            className="rounded-full bg-ink px-4 py-2.5 text-[13.5px] font-[520] text-paper shadow-[var(--shadow-lift)]"
          >
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
