import { useEffect } from 'react'
import { Link } from 'react-router'
import Icon from './Icon'

const VISIBLE_FOR_MS = 5000

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), VISIBLE_FOR_MS)
    return () => clearTimeout(timer)
  }, [toast.id, onDismiss])

  return (
    <div className="on-dark pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-control bg-ink py-2 pr-2 pl-4 text-sm text-white shadow-card motion-safe:animate-toast-in">
      <Icon
        name={toast.tone === 'success' ? 'check' : 'alert'}
        className="size-5 shrink-0 text-primary-soft"
      />
      <p className="min-w-0 flex-1 py-1 font-medium break-words">{toast.message}</p>
      {toast.action && (
        <Link
          to={toast.action.to}
          onClick={() => onDismiss(toast.id)}
          className="shrink-0 rounded-control px-2 py-1.5 font-bold underline underline-offset-4"
        >
          {toast.action.label}
        </Link>
      )}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss message"
        className="grid size-9 shrink-0 place-items-center rounded-control hover:bg-white/15"
      >
        <Icon name="close" className="size-4" />
      </button>
    </div>
  )
}

/**
 * Where toasts appear. The region is always in the page, even when empty, because screen
 * readers only announce changes inside a live region that already existed.
 */
export default function ToastRegion({ toasts, onDismiss }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
