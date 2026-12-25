import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { createJsonStore } from '../lib/storage'
import { WishlistContext } from './WishlistContext'

const WISHLIST_STORAGE_KEY = 'wishlist'

function loadWishlist(store) {
  const saved = store.read(WISHLIST_STORAGE_KEY, [])
  return Array.isArray(saved) ? saved.filter((slug) => typeof slug === 'string') : []
}

function wishlistReducer(slugs, action) {
  switch (action.type) {
    case 'toggled':
      return slugs.includes(action.slug)
        ? slugs.filter((slug) => slug !== action.slug)
        : [...slugs, action.slug]
    case 'forgotten':
      return slugs.filter((slug) => !action.slugs.includes(slug))
    default:
      throw new Error(`Unknown wishlist action: ${action.type}`)
  }
}

export default function WishlistProvider({ storage, children }) {
  const store = useMemo(() => createJsonStore(storage), [storage])
  const [slugs, dispatch] = useReducer(wishlistReducer, store, loadWishlist)

  useEffect(() => {
    store.write(WISHLIST_STORAGE_KEY, slugs)
  }, [store, slugs])

  const has = useCallback((slug) => slugs.includes(slug), [slugs])
  const toggle = useCallback((slug) => dispatch({ type: 'toggled', slug }), [])
  const forget = useCallback((gone) => dispatch({ type: 'forgotten', slugs: gone }), [])

  const value = useMemo(() => ({ slugs, has, toggle, forget }), [slugs, has, toggle, forget])

  return <WishlistContext value={value}>{children}</WishlistContext>
}
