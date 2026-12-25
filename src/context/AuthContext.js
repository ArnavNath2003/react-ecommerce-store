import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/**
 * `status` is 'loading' until the saved session has been checked, then 'ready'.
 * `user` is the signed-in user or null. `signIn`, `register` and `signOut` change it.
 */
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AppProviders>.')
  return auth
}
