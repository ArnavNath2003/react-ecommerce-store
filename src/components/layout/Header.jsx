import { useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import brand from '../../data/brand.json'
import { cx } from '../../lib/cx'
import { pluralise } from '../../lib/format'
import Icon from '../ui/Icon'
import Logo from '../ui/Logo'
import AccountMenu from './AccountMenu'
import MobileNav from './MobileNav'
import SearchBox from './SearchBox'

const iconButtonClass =
  'relative grid size-11 place-items-center rounded-control hover:bg-primary-soft'

function CountBubble({ count }) {
  if (count === 0) return null
  return (
    <span
      aria-hidden="true"
      className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-pill bg-accent-dark px-1 text-xs leading-none font-bold text-white"
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

/**
 * The sticky bar with the logo, search box and the account, wishlist and cart buttons.
 * On narrow screens the search box wraps onto a second line and the links move into a menu.
 */
export default function Header() {
  const cart = useCart()
  const wishlist = useWishlist()
  const [menuOpen, setMenuOpen] = useState(false)
  const cartCount = cart.totals.itemCount
  const wishlistCount = wishlist.slugs.length

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-cream">
      <div className="page-container flex flex-wrap items-center gap-x-2 gap-y-2 py-2.5 md:flex-nowrap md:gap-x-6">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className={cx(iconButtonClass, '-ml-2.5 lg:hidden')}
        >
          <Icon name="menu" className="size-6" />
        </button>

        <Link to="/" aria-label={`${brand.name} home`} className="rounded-control">
          <Logo />
        </Link>

        <div className="order-last w-full md:order-none md:w-auto md:max-w-xl md:flex-1">
          <SearchBox />
        </div>

        <div className="ml-auto flex items-center">
          <AccountMenu />
          <Link
            to="/wishlist"
            aria-label={`Wishlist, ${pluralise(wishlistCount, 'item')}`}
            className={iconButtonClass}
          >
            <Icon name="heart" className="size-6" />
            <CountBubble count={wishlistCount} />
          </Link>
          <button
            type="button"
            onClick={cart.openPanel}
            aria-label={`Cart, ${pluralise(cartCount, 'item')}`}
            className={cx(iconButtonClass, '-mr-2.5')}
          >
            <Icon name="bag" className="size-6" />
            <CountBubble count={cartCount} />
          </button>
        </div>
      </div>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  )
}
