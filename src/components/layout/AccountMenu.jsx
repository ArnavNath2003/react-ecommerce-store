import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { useSignOut } from '../../hooks/useSignOut'
import { authPath } from '../../lib/authRedirect'
import { buttonStyles } from '../ui/buttonStyles'
import Icon from '../ui/Icon'

const itemClass =
  'block w-full rounded-control px-3 py-2.5 text-left text-sm font-semibold hover:bg-primary-soft'

/**
 * The account button in the header and the small menu under it: sign-in links for a visitor;
 * orders, wishlist and sign-out for a customer. The menu closes on Escape, on a press outside
 * it, when keyboard focus leaves it, and when one of its items is chosen.
 */
export default function AccountMenu() {
  const { user, status } = useAuth()
  const signOut = useSignOut()
  const location = useLocation()
  const menuId = useId()
  const containerRef = useRef(null)
  const buttonRef = useRef(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    function closeOnOutsidePress(event) {
      if (!containerRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [open])

  function closeOnEscape(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      buttonRef.current.focus()
    }
  }

  function closeWhenFocusLeaves(event) {
    const movedTo = event.relatedTarget
    if (movedTo && !event.currentTarget.contains(movedTo)) setOpen(false)
  }

  function handleSignOut() {
    setOpen(false)
    signOut()
  }

  const here = location.pathname + location.search
  const close = () => setOpen(false)

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={closeOnEscape}
      onBlur={closeWhenFocusLeaves}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className="flex h-11 items-center gap-1.5 rounded-control px-2.5 text-sm font-semibold hover:bg-primary-soft"
      >
        <Icon name="user" />
        <span className="sr-only sm:not-sr-only sm:max-w-28 sm:truncate">
          {user ? user.name.split(' ')[0] : 'Account'}
        </span>
        <Icon name="chevronDown" className="hidden size-4 sm:block" />
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute top-full right-0 z-40 mt-2 w-64 rounded-card border border-line bg-white p-2 shadow-card"
      >
        {status === 'loading' && (
          <p className="px-3 py-2.5 text-sm text-muted">Checking your session…</p>
        )}

        {status === 'ready' && user && (
          <>
            <div className="border-b border-line px-3 pt-1.5 pb-3">
              <p className="truncate text-sm font-bold">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
            <ul className="pt-2">
              <li>
                <Link to="/orders" onClick={close} className={itemClass}>
                  Your orders
                </Link>
              </li>
              <li>
                <Link to="/wishlist" onClick={close} className={itemClass}>
                  Wishlist
                </Link>
              </li>
              <li>
                <button type="button" onClick={handleSignOut} className={itemClass}>
                  Sign out
                </button>
              </li>
            </ul>
          </>
        )}

        {status === 'ready' && !user && (
          <div className="space-y-2 p-2">
            <p className="text-sm text-muted">Sign in to check out and see your orders.</p>
            <Link
              to={authPath('/signin', here)}
              onClick={close}
              className={buttonStyles({ fullWidth: true })}
            >
              Sign in
            </Link>
            <Link
              to={authPath('/register', here)}
              onClick={close}
              className={buttonStyles({ variant: 'secondary', fullWidth: true })}
            >
              Create account
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
