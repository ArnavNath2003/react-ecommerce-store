import { createContext, useContext } from 'react'

export const ApiContext = createContext(null)

/** The data layer chosen at start-up: the local adapter or the REST adapter. */
export function useApi() {
  const api = useContext(ApiContext)
  if (!api) throw new Error('useApi must be used inside <AppProviders>.')
  return api
}
