import { useEffect, useRef } from 'react'

/**
 * Android hardware-back support: every open overlay/sheet registers a close handler;
 * the back button closes the topmost one instead of quitting the app.
 */
const stack: (() => void)[] = []

export function useBack(active: boolean, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    const h = () => ref.current()
    stack.push(h)
    return () => {
      const i = stack.lastIndexOf(h)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [active])
}

export function handleBack(): boolean {
  const top = stack[stack.length - 1]
  if (!top) return false
  top()
  return true
}
