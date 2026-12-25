import { createContext, useContext } from 'react'

export const WishlistContext = createContext(null)

/**
 * The wishlist: the slugs of saved products, `has(slug)`, `toggle(slug)`, and `forget(slugs)`
 * for products that are no longer sold.
 */
export function useWishlist() {
  const wishlist = useContext(WishlistContext)
  if (!wishlist) throw new Error('useWishlist must be used inside <AppProviders>.')
  return wishlist
}
