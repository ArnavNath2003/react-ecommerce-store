import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { authPath } from '../../lib/authRedirect'
import Skeleton from '../ui/Skeleton'

/**
 * Guards the routes nested inside it. A visitor who is not signed in is sent to the sign-in
 * page with the address they wanted in the "next" parameter, and is brought back after
 * signing in. While the saved session is still being checked, a placeholder is shown.
 *
 * Someone who signs out while on a guarded page goes to the home page instead: asking them
 * to sign in again straight away would make no sense.
 */
export default function RequireAuth() {
  const { user, status } = useAuth()
  const location = useLocation()
  const [wasSignedIn, setWasSignedIn] = useState(false)
  if (user && !wasSignedIn) setWasSignedIn(true)

  if (status === 'loading') {
    return (
      <div className="page-container space-y-4 py-10" aria-busy="true">
        <span className="sr-only">Checking your session</span>
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (!user) {
    const signIn = authPath('/signin', location.pathname + location.search)
    return <Navigate to={wasSignedIn ? '/' : signIn} replace />
  }

  return <Outlet />
}
