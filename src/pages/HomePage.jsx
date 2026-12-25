import { useCallback } from 'react'
import { Link } from 'react-router'
import ProductArt from '../components/product/ProductArt'
import ProductGrid from '../components/product/ProductGrid'
import ButtonLink from '../components/ui/ButtonLink'
import ErrorState from '../components/ui/ErrorState'
import Icon from '../components/ui/Icon'
import Skeleton from '../components/ui/Skeleton'
import { useApi } from '../context/ApiContext'
import brand from '../data/brand.json'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { sortProducts } from '../lib/catalogueQuery'
import { CATEGORIES } from '../lib/categories'
import { formatPrice, pluralise } from '../lib/format'
import { MAX_LIMIT } from '../lib/paging'
import { shopPath } from '../lib/shopParams'

const { rules } = brand
const SECTION_SIZE = 4
const [welcomeCoupon] = rules.coupons

/** One large tile with two small ones stacked beside it. */
const HERO_TILE_SHAPES = ['col-span-2 row-span-2', 'aspect-square', 'aspect-square']

const cancellableStatuses = rules.orderStatuses.filter((status) =>
  rules.statusTransitions[status].includes('cancelled'),
)

function isBestseller(product) {
  return product.badge === 'Bestseller'
}

/** What the shop promises, each one read from the business rules in brand.json. */
const PROMISES = [
  {
    icon: 'truck',
    title: `Free shipping from ${formatPrice(rules.freeShippingOver)}`,
    text: `Smaller orders ship for a flat ${formatPrice(rules.shippingFee)}.`,
  },
  {
    icon: 'tag',
    title: `${welcomeCoupon.value}% off with ${welcomeCoupon.code}`,
    text: 'A demo coupon that works on any order.',
  },
  {
    icon: 'undo',
    title: 'Change of mind is fine',
    text: `Cancel an order yourself while it is ${cancellableStatuses.join(' or ')}.`,
  },
  {
    icon: 'shield',
    title: 'No payment details',
    text: 'Checkout is a demo step. Nothing is charged or delivered.',
  },
]

/**
 * Pictures for the hero: one bestseller from each category, in the shop's category order, so
 * the tiles show a plant next to desk goods instead of three similar things.
 */
function heroPicks(products) {
  const bestsellers = products.filter(isBestseller)
  return CATEGORIES.flatMap(
    ({ slug }) => bestsellers.find((product) => product.category === slug) ?? [],
  ).slice(0, HERO_TILE_SHAPES.length)
}

function SectionHeading({ id, title, linkTo, linkLabel }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 id={id} className="text-2xl font-extrabold tracking-tight">
        {title}
      </h2>
      {linkTo && (
        <Link
          to={linkTo}
          className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary underline-offset-4 hover:underline"
        >
          {linkLabel}
          <Icon name="arrowRight" className="size-4" />
        </Link>
      )}
    </div>
  )
}

function Hero({ tiles }) {
  return (
    <section className="bg-sand">
      <div className="page-container grid items-center gap-8 py-10 md:grid-cols-2 md:py-14 lg:gap-14">
        <div>
          <p className="inline-block rounded-pill bg-white px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
            Demo store
          </p>
          <h1 className="mt-4 text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-5xl">
            {brand.tagline}
          </h1>
          <p className="mt-4 max-w-lg text-lg text-ink/80">
            Easy-care plants, the pots to keep them in, and the lamps, notebooks and mugs that make
            a desk a nicer place to sit down at.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink to="/shop" size="lg">
              Shop everything
            </ButtonLink>
            <ButtonLink to={shopPath({ category: 'plants' })} size="lg" variant="secondary">
              Browse plants
            </ButtonLink>
          </div>
        </div>

        <ul className="grid grid-cols-3 grid-rows-2 gap-3 sm:gap-4">
          {tiles
            ? tiles.map((product, index) => (
                <li key={product.id} className={HERO_TILE_SHAPES[index]}>
                  <Link
                    to={`/product/${product.slug}`}
                    className="block h-full overflow-hidden rounded-card border border-line transition-shadow hover:shadow-card"
                  >
                    <ProductArt art={product.art} className="block size-full" />
                    <span className="sr-only">{product.name}</span>
                  </Link>
                </li>
              ))
            : HERO_TILE_SHAPES.map((shape, index) => (
                <li key={index} className={shape} aria-hidden="true">
                  <Skeleton className="size-full rounded-card bg-white/60" />
                </li>
              ))}
        </ul>
      </div>
    </section>
  )
}

function Promises() {
  return (
    <section aria-labelledby="promises-heading" className="border-b border-line bg-white">
      <h2 id="promises-heading" className="sr-only">
        What to expect
      </h2>
      <ul className="page-container grid gap-x-6 gap-y-5 py-7 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map(({ icon, title, text }) => (
          <li key={title} className="flex gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-pill bg-primary-soft text-primary">
              <Icon name={icon} />
            </span>
            <div>
              <p className="font-bold">{title}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CategoryTiles({ categories, products }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
      {categories.map((category) => {
        const sample = products.find((product) => product.category === category.slug)
        return (
          <li key={category.slug}>
            <Link
              to={shopPath({ category: category.slug })}
              className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-shadow hover:shadow-card"
            >
              {sample && <ProductArt art={sample.art} className="block aspect-[4/3] w-full" />}
              <span className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
                <span className="font-bold group-hover:underline">{category.name}</span>
                <span className="text-sm text-muted">{category.blurb}</span>
                <span className="mt-auto pt-1.5 text-xs font-semibold text-primary">
                  {pluralise(category.productCount, 'product')}
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function CategoryTilesSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5" aria-busy="true">
      {Array.from({ length: 5 }, (_, index) => (
        <li key={index} aria-hidden="true">
          <Skeleton className="h-56 w-full rounded-card" />
        </li>
      ))}
    </ul>
  )
}

export default function HomePage() {
  usePageMeta()
  const api = useApi()

  const loadProducts = useCallback(
    () => api.listProducts({ sort: 'popular', limit: MAX_LIMIT }),
    [api],
  )
  const loadCategories = useCallback(() => api.listCategories(), [api])
  const productsRequest = useAsync(loadProducts)
  const categoriesRequest = useAsync(loadCategories)

  const products = productsRequest.data?.items
  const categories = categoriesRequest.data?.items
  const bestsellers = products?.filter(isBestseller).slice(0, SECTION_SIZE)
  const newArrivals = products && sortProducts(products, 'newest').slice(0, SECTION_SIZE)
  const error = productsRequest.error ?? categoriesRequest.error

  function retry() {
    productsRequest.reload()
    categoriesRequest.reload()
  }

  return (
    <>
      <Hero tiles={products ? heroPicks(products) : null} />
      <Promises />

      {error ? (
        <ErrorState error={error} onRetry={retry} />
      ) : (
        <div className="page-container space-y-14 pt-12">
          <section aria-labelledby="categories-heading">
            <SectionHeading id="categories-heading" title="Shop by category" />
            {categories && products ? (
              <CategoryTiles categories={categories} products={products} />
            ) : (
              <CategoryTilesSkeleton />
            )}
          </section>

          <section aria-labelledby="bestsellers-heading">
            <SectionHeading
              id="bestsellers-heading"
              title="Bestsellers"
              linkTo={shopPath({ sort: 'popular' })}
              linkLabel="Most popular"
            />
            <ProductGrid products={bestsellers} placeholders={SECTION_SIZE} />
          </section>

          <section aria-labelledby="new-heading">
            <SectionHeading
              id="new-heading"
              title="New arrivals"
              linkTo="/shop"
              linkLabel="Newest first"
            />
            <ProductGrid products={newArrivals} placeholders={SECTION_SIZE} />
          </section>
        </div>
      )}
    </>
  )
}
