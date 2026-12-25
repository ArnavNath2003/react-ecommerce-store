import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

/** Signs the customer out, confirms it with a toast and goes to the home page. */
export function useSignOut() {
  const { signOut } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  return useCallback(async () => {
    await signOut()
    notify({ message: 'You are signed out.' })
    navigate('/')
  }, [signOut, notify, navigate])
}
