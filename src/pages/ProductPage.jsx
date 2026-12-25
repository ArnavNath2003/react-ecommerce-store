import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import Badge from '../components/product/Badge'
import Price from '../components/product/Price'
import ProductArt from '../components/product/ProductArt'
import ProductGrid from '../components/product/ProductGrid'
import Rating from '../components/product/Rating'
import StockNote from '../components/product/StockNote'
import WishlistButton from '../components/product/WishlistButton'
import Breadcrumbs from '../components/ui/Breadcrumbs'
import Button from '../components/ui/Button'
import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import Icon from '../components/ui/Icon'
import QuantityStepper from '../components/ui/QuantityStepper'
import Skeleton from '../components/ui/Skeleton'
import { useApi } from '../context/ApiContext'
import { useCart } from '../context/CartContext'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { categoryName } from '../lib/categories'
import { purchaseLimit, quantityLimitNote } from '../lib/pricing'
import { shopPath } from '../lib/shopParams'

const RELATED_COUNT = 4

function ProductSkeleton() {
  return (
    <div className="page-container py-6 sm:py-8" aria-busy="true">
      <span className="sr-only">Loading product</span>
      <Skeleton className="h-5 w-64" />
      <div className="mt-5 grid gap-8 md:grid-cols-2 lg:gap-14">
        <Skeleton className="aspect-square w-full rounded-card" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  )
}

/** The quantity stepper and the add-to-cart button. What is already in the cart counts towards the limit. */
function AddToCart({ product }) {
  const cart = useCart()
  const [quantity, setQuantity] = useState(1)
  const inCart = cart.quantityOf(product.id)
  const room = purchaseLimit(product) - inCart

  if (product.stock <= 0) {
    return (
      <Button size="lg" fullWidth disabled>
        Out of stock
      </Button>
    )
  }

  if (room <= 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm font-medium text-muted">
          You have {inCart} in your cart. {quantityLimitNote(product, inCart)}
        </p>
        <Button size="lg" variant="secondary" fullWidth onClick={cart.openPanel}>
          View cart
        </Button>
      </div>
    )
  }

  const chosen = Math.min(quantity, room)
  const limitNote = chosen === room ? quantityLimitNote(product, inCart + chosen) : null

  function addToCart() {
    cart.add(product, chosen)
    setQuantity(1)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper value={chosen} max={room} onChange={setQuantity} itemName={product.name} />
        <Button size="lg" className="min-w-44 flex-1" onClick={addToCart}>
          <Icon name="bag" />
          Add to cart
        </Button>
      </div>
      <p className="min-h-5 text-sm text-muted" aria-live="polite">
        {inCart > 0 && `${inCart} already in your cart. `}
        {limitNote}
      </p>
    </div>
  )
}

function ProductDetails({ product }) {
  const api = useApi()

  const loadRelated = useCallback(
    () => api.listProducts({ category: product.category, limit: RELATED_COUNT + 1 }),
    [api, product.category],
  )
  const relatedRequest = useAsync(loadRelated)
  const related = relatedRequest.data?.items
    .filter((candidate) => candidate.id !== product.id)
    .slice(0, RELATED_COUNT)

  return (
    <div className="page-container py-6 sm:py-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/shop' },
          { label: categoryName(product.category), to: shopPath({ category: product.category }) },
          { label: product.name },
        ]}
      />

      <div className="mt-5 grid gap-8 md:grid-cols-2 lg:gap-14">
        <div className="relative self-start overflow-hidden rounded-card border border-line md:sticky md:top-24">
          <ProductArt
            art={product.art}
            label={`Illustration of ${product.name}`}
            className="block aspect-square w-full"
          />
          {product.badge && <Badge className="absolute top-4 left-4">{product.badge}</Badge>}
        </div>

        <div>
          <p className="text-sm font-semibold tracking-wide text-muted uppercase">
            {categoryName(product.category)}
          </p>
          <div className="mt-1.5 flex items-start justify-between gap-4">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{product.name}</h1>
            <WishlistButton product={product} className="mt-0.5 size-11 shrink-0" />
          </div>
          <p className="mt-2 text-lg text-ink/80">{product.shortDescription}</p>

          <div className="mt-4">
            <Rating rating={product.rating} count={product.ratingCount} detailed />
          </div>
          <div className="mt-4">
            <Price product={product} large />
          </div>
          <StockNote product={product} className="mt-3" />

          <div className="mt-6">
            <AddToCart product={product} />
          </div>

          <p className="mt-6 border-t border-line pt-6 leading-relaxed">{product.description}</p>

          <h2 className="mt-7 text-lg font-extrabold tracking-tight">Features</h2>
          <ul className="mt-3 space-y-2">
            {product.features.map((feature) => (
              <li key={feature} className="flex gap-2.5">
                <Icon name="check" className="mt-0.5 size-5 shrink-0 text-success" />
                {feature}
              </li>
            ))}
          </ul>

          <h2 className="mt-7 text-lg font-extrabold tracking-tight">Specifications</h2>
          <table className="mt-3 w-full text-left text-sm">
            <tbody className="divide-y divide-line border-y border-line">
              {Object.entries(product.specs).map(([name, value]) => (
                <tr key={name}>
                  <th scope="row" className="w-2/5 py-2.5 pr-4 font-semibold text-muted">
                    {name}
                  </th>
                  <td className="py-2.5 font-medium">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {related?.length !== 0 && (
        <section aria-labelledby="related-heading" className="mt-14">
          <h2 id="related-heading" className="mb-5 text-2xl font-extrabold tracking-tight">
            More in {categoryName(product.category)}
          </h2>
          <ProductGrid products={related} placeholders={RELATED_COUNT} />
        </section>
      )}
    </div>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const api = useApi()
  const loadProduct = useCallback(() => api.getProduct(slug), [api, slug])
  const { data, error, reload } = useAsync(loadProduct)
  const product = data?.product
  const notFound = error?.code === 'NOT_FOUND'

  usePageMeta({
    title: product?.name ?? (notFound ? 'Product not found' : undefined),
    description: product?.shortDescription,
  })

  if (notFound) {
    return (
      <EmptyState headingLevel={1} icon="search" title="We could not find that product">
        <p>It may have been removed, or the link may be wrong.</p>
        <ButtonLink to="/shop">Back to the shop</ButtonLink>
      </EmptyState>
    )
  }
  if (error) return <ErrorState headingLevel={1} error={error} onRetry={reload} />
  if (!product) return <ProductSkeleton />

  // The key gives each product its own component instance, so the chosen quantity resets.
  return <ProductDetails key={product.id} product={product} />
}
