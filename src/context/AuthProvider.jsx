import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { useApi } from './ApiContext'
import { AuthContext } from './AuthContext'

const initialState = { status: 'loading', user: null }

function authReducer(state, action) {
  switch (action.type) {
    case 'session_checked':
      // A sign-in that finished while the check was still running wins over its result.
      return state.status === 'loading' ? { status: 'ready', user: action.user } : state
    case 'signed_in':
      return { status: 'ready', user: action.user }
    case 'signed_out':
      return { status: 'ready', user: null }
    default:
      throw new Error(`Unknown auth action: ${action.type}`)
  }
}

export default function AuthProvider({ children }) {
  const api = useApi()
  const [state, dispatch] = useReducer(authReducer, initialState)

  useEffect(() => {
    let active = true
    api.me().then(
      ({ user }) => active && dispatch({ type: 'session_checked', user }),
      () => active && dispatch({ type: 'session_checked', user: null }),
    )
    return () => {
      active = false
    }
  }, [api])

  const signIn = useCallback(
    async (credentials) => {
      const { user } = await api.login(credentials)
      dispatch({ type: 'signed_in', user })
      return user
    },
    [api],
  )

  const register = useCallback(
    async (details) => {
      const { user } = await api.register(details)
      dispatch({ type: 'signed_in', user })
      return user
    },
    [api],
  )

  const signOut = useCallback(async () => {
    await api.logout()
    dispatch({ type: 'signed_out' })
  }, [api])

  const value = useMemo(
    () => ({ ...state, signIn, register, signOut }),
    [state, signIn, register, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
