import { useEffect, useRef, useState } from 'react'

/**
 * Plays once when the element scrolls into view.
 * `rise` lifts the element into place, `unwrap` uncovers its first child from the bottom up.
 * Anything already above the screen, for example after going back, is shown at once.
 */
export default function Reveal({ as: Tag = 'div', kind = 'rise', delay = 0, className = '', style, ...props }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return
      setShown(true)
      observer.disconnect()
    }, { rootMargin: '0px 0px 80px 0px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return <Tag ref={ref} data-reveal={kind} data-shown={shown || undefined} style={{ '--reveal-delay': `${delay}ms`, ...style }} className={className} {...props} />
}
