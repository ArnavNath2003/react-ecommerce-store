import { Link, useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { useSignOut } from '../../hooks/useSignOut'
import { authPath } from '../../lib/authRedirect'
import { CATEGORIES } from '../../lib/categories'
import { shopPath } from '../../lib/shopParams'
import SlideOver from '../ui/SlideOver'

const linkClass =
  'block w-full rounded-control px-3 py-3 text-left text-base font-semibold hover:bg-primary-soft'

/** The navigation as a slide-over panel, for screens too narrow for the header's link row. */
export default function MobileNav({ open, onClose }) {
  const { user } = useAuth()
  const signOut = useSignOut()
  const location = useLocation()
  const here = location.pathname + location.search

  function handleSignOut() {
    onClose()
    signOut()
  }

  return (
    <SlideOver open={open} onClose={onClose} title="Menu" side="left">
      <nav aria-label="Main">
        <ul>
          <li>
            <Link to="/shop" onClick={onClose} className={linkClass}>
              Shop all
            </Link>
          </li>
          {CATEGORIES.map((category) => (
            <li key={category.slug}>
              <Link
                to={shopPath({ category: category.slug })}
                onClick={onClose}
                className={linkClass}
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Account" className="mt-4 border-t border-line pt-4">
        <ul>
          <li>
            <Link to="/wishlist" onClick={onClose} className={linkClass}>
              Wishlist
            </Link>
          </li>
          {user ? (
            <>
              <li>
                <Link to="/orders" onClick={onClose} className={linkClass}>
                  Your orders
                </Link>
              </li>
              <li>
                <button type="button" onClick={handleSignOut} className={linkClass}>
                  Sign out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to={authPath('/signin', here)} onClick={onClose} className={linkClass}>
                  Sign in
                </Link>
              </li>
              <li>
                <Link to={authPath('/register', here)} onClick={onClose} className={linkClass}>
                  Create account
                </Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </SlideOver>
  )
}
