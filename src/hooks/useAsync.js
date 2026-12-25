import { useCallback, useEffect, useState } from 'react'

const NOTHING_LOADED = { load: null, attempt: 0, data: undefined, error: null }

/**
 * Runs an async loader and tracks its result.
 *
 * The loader's identity is the request key: wrap it in useCallback so that it changes only
 * when its inputs do. A response that arrives after the loader changed is ignored, so a slow
 * old request can never overwrite a newer one.
 *
 * Returns { data, error, loading, previousData, reload }. `data` is undefined until the
 * current loader has answered; `previousData` keeps the last answer meanwhile, so a list can
 * stay on screen while its next page loads. `reload` runs the same loader again.
 */
export function useAsync(load) {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState(NOTHING_LOADED)

  useEffect(() => {
    let active = true
    load().then(
      (data) => {
        if (active) setSettled({ load, attempt, data, error: null })
      },
      (error) => {
        if (active) setSettled((previous) => ({ load, attempt, data: previous.data, error }))
      },
    )
    return () => {
      active = false
    }
  }, [load, attempt])

  const reload = useCallback(() => setAttempt((count) => count + 1), [])

  const isCurrent = settled.load === load && settled.attempt === attempt
  const failed = isCurrent && settled.error !== null

  return {
    data: isCurrent && !failed ? settled.data : undefined,
    previousData: settled.data,
    error: failed ? settled.error : null,
    loading: !isCurrent,
    reload,
  }
}
