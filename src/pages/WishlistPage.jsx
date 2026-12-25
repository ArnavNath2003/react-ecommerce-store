import { useCallback, useEffect, useState } from 'react'
import ProductGrid from '../components/product/ProductGrid'
import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import { useApi } from '../context/ApiContext'
import { useToast } from '../context/ToastContext'
import { useWishlist } from '../context/WishlistContext'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { pluralise } from '../lib/format'

function goneMessage(count) {
  return count === 1
    ? 'A saved product is no longer sold, so it was taken off your wishlist.'
    : `${count} saved products are no longer sold, so they were taken off your wishlist.`
}

export default function WishlistPage() {
  usePageMeta({ title: 'Your wishlist' })
  const api = useApi()
  const { notify } = useToast()
  const { slugs, forget } = useWishlist()

  // The wishlist stores slugs only. Products are loaded once for the slugs saved when the page
  // opens; taking one off the list afterwards just hides its card, with no second request.
  const [slugsAtOpen] = useState(slugs)
  const loadSaved = useCallback(async () => {
    const lookups = slugsAtOpen.map((slug) =>
      api.getProduct(slug).then(
        (response) => response.product,
        (error) => {
          if (error.code === 'NOT_FOUND') return null
          throw error
        },
      ),
    )
    const found = await Promise.all(lookups)
    return {
      products: found.filter(Boolean),
      missingSlugs: slugsAtOpen.filter((_, index) => found[index] === null),
    }
  }, [api, slugsAtOpen])
  const { data, error, reload } = useAsync(loadSaved)
  const products = data?.products.filter((product) => slugs.includes(product.slug))

  // A saved product that the shop no longer sells is taken off the list, so that the count in
  // the header, the line under the heading and the cards on the page all agree.
  const missingSlugs = data?.missingSlugs
  useEffect(() => {
    if (!missingSlugs?.length) return
    forget(missingSlugs)
    notify({ tone: 'info', message: goneMessage(missingSlugs.length) })
  }, [missingSlugs, forget, notify])

  let content
  if (slugs.length === 0) {
    content = (
      <EmptyState icon="heart" title="Nothing saved yet">
        <p>Tap the heart on a product to keep it here for later.</p>
        <ButtonLink to="/shop">Browse the shop</ButtonLink>
      </EmptyState>
    )
  } else if (error) {
    content = <ErrorState error={error} onRetry={reload} />
  } else {
    content = <ProductGrid products={products} placeholders={Math.min(slugs.length, 4)} />
  }

  return (
    <div className="page-container py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your wishlist</h1>
      <p className="mt-2 mb-6 text-muted">
        {slugs.length === 0
          ? 'Saved products are kept in this browser.'
          : `${pluralise(slugs.length, 'saved product')}, kept in this browser.`}
      </p>
      {content}
    </div>
  )
}
