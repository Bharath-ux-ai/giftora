import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'

/** Side panel built on <dialog>, which gives focus trapping and Escape to close for free. */
export default function Drawer({ open, onClose, title, side = 'left', children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [open])

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title} className={`drawer ${side === 'right' ? 'drawer-right' : ''}`}>
      <div className="mb-6 flex items-center justify-between">
        <p className="font-display text-2xl">{title}</p>
        <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-11 place-items-center">
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
