import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Link } from 'react-router'

const ToastContext = createContext(null)

/** One message at a time, announced to screen readers. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const notify = useCallback((message, action) => {
    clearTimeout(timer.current)
    setToast({ message, action, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), 5000)
  }, [])

  return (
    <ToastContext value={notify}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:right-6 sm:bottom-6">
        {toast && (
          <div key={toast.id} className="toast bg-charcoal text-white rounded-xl pointer-events-auto flex items-center gap-6 px-5 py-4 text-[0.9375rem]">
            <span>{toast.message}</span>
            {toast.action && (
              <Link to={toast.action.to} onClick={() => setToast(null)} className="shrink-0 text-satin underline underline-offset-4 hover:text-white">
                {toast.action.label}
              </Link>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  )
}

export const useToast = () => useContext(ToastContext)
