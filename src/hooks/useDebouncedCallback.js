import { useCallback, useEffect, useRef } from 'react'

/**
 * Returns [run, cancel]. `run(...args)` calls `callback` once, `delayMs` after the last time
 * `run` was called; `cancel()` drops a pending call. A pending call is also dropped when the
 * component unmounts. The newest `callback` is always the one that runs.
 */
export function useDebouncedCallback(callback, delayMs) {
  const timer = useRef(null)
  const latest = useRef(callback)

  useEffect(() => {
    latest.current = callback
  })

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = null
  }, [])

  const run = useCallback(
    (...args) => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        timer.current = null
        latest.current(...args)
      }, delayMs)
    },
    [delayMs],
  )

  useEffect(() => cancel, [cancel])

  return [run, cancel]
}
