import { useEffect, useRef } from 'react'

/**
 * Sets --p on the element from 0 to 1 while its top edge travels between two heights
 * of the screen (1 is the bottom, 0 the top). It writes a CSS variable, so nothing re-renders.
 */
export function useScrollProgress(from, to) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    let frame = 0
    const update = () => {
      frame = 0
      const top = el.getBoundingClientRect().top / window.innerHeight
      el.style.setProperty('--p', Math.min(1, Math.max(0, (from - top) / (from - to))).toFixed(4))
    }
    const request = () => { frame ||= requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [from, to])
  return ref
}
