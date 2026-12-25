import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

/** `notify({ message, tone?, action? })` shows a short message; `dismiss(id)` removes one early. */
export function useToast() {
  const toast = useContext(ToastContext)
  if (!toast) throw new Error('useToast must be used inside <AppProviders>.')
  return toast
}
