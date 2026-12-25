import { useCallback, useMemo, useReducer, useRef } from 'react'
import ToastRegion from '../components/ui/ToastRegion'
import { ToastContext } from './ToastContext'

const MAX_VISIBLE = 3

function toastReducer(toasts, action) {
  switch (action.type) {
    case 'shown':
      return [...toasts, action.toast].slice(-MAX_VISIBLE)
    case 'dismissed':
      return toasts.filter((toast) => toast.id !== action.id)
    default:
      throw new Error(`Unknown toast action: ${action.type}`)
  }
}

export default function ToastProvider({ children }) {
  const [toasts, dispatch] = useReducer(toastReducer, [])
  const nextId = useRef(1)

  const notify = useCallback(({ message, tone = 'success', action = null }) => {
    const id = nextId.current
    nextId.current += 1
    dispatch({ type: 'shown', toast: { id, message, tone, action } })
  }, [])

  const dismiss = useCallback((id) => dispatch({ type: 'dismissed', id }), [])

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss])

  return (
    <ToastContext value={value}>
      {children}
      <ToastRegion toasts={toasts} onDismiss={dismiss} />
    </ToastContext>
  )
}
