import { useWishlist } from '../../context/WishlistContext'
import { cx } from '../../lib/cx'
import Icon from '../ui/Icon'

/** A heart that saves a product to the wishlist or takes it off again. */
export default function WishlistButton({ product, className }) {
  const wishlist = useWishlist()
  const saved = wishlist.has(product.slug)

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${product.name} to wishlist`}
      onClick={() => wishlist.toggle(product.slug)}
      className={cx(
        'grid size-10 place-items-center rounded-pill border border-line bg-white hover:border-muted',
        saved ? 'text-accent-dark' : 'text-ink',
        className,
      )}
    >
      <Icon name="heart" filled={saved} />
    </button>
  )
}
