import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ProductGrid from '../components/product/ProductGrid'
import ActiveFilters from '../components/shop/ActiveFilters'
import Pagination from '../components/shop/Pagination'
import ShopFilters from '../components/shop/ShopFilters'
import Breadcrumbs from '../components/ui/Breadcrumbs'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import Icon from '../components/ui/Icon'
import SlideOver from '../components/ui/SlideOver'
import { useApi } from '../context/ApiContext'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { SORT_OPTIONS } from '../lib/catalogueQuery'
import { CATEGORIES } from '../lib/categories'
import { pluralise } from '../lib/format'
import { DEFAULT_LIMIT } from '../lib/paging'
import {
  NO_FILTERS,
  buildShopParams,
  countActiveFilters,
  parseShopParams,
  shopPath,
} from '../lib/shopParams'

const PAGE_SIZE = DEFAULT_LIMIT

function describeView(filters) {
  const category = CATEGORIES.find(({ slug }) => slug === filters.category)
  if (category) return { heading: category.name, intro: category.blurb }
  if (filters.search) {
    return { heading: `Results for “${filters.search}”`, intro: 'Products that match your search.' }
  }
  return { heading: 'Shop all', intro: 'Everything we sell, from plants to pens.' }
}

function resultSummary(result) {
  if (!result) return 'Loading products…'
  if (result.total === 0) return 'No products'
  const first = (result.page - 1) * result.limit + 1
  const last = first + result.items.length - 1
  return `Showing ${first} to ${last} of ${pluralise(result.total, 'product')}`
}

/**
 * The product list. Its filters, sort order and page number are not React state: they are
 * read from the URL query string on every render, and every control changes the URL. That
 * makes a filtered view something you can link to, reload and step through with the back
 * button.
 */
export default function ShopPage() {
  const api = useApi()
  const sortId = useId()
  const summaryRef = useRef(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [panelOpen, setPanelOpen] = useState(false)
  const filters = useMemo(() => parseShopParams(searchParams), [searchParams])
  const view = describeView(filters)

  usePageMeta({ title: view.heading, description: view.intro })

  const loadProducts = useCallback(
    () => api.listProducts({ ...filters, limit: PAGE_SIZE }),
    [api, filters],
  )
  const loadCategories = useCallback(() => api.listCategories(), [api])
  const productsRequest = useAsync(loadProducts)
  const categoriesRequest = useAsync(loadCategories)

  // While the next result loads, the previous one stays on screen (dimmed) instead of a skeleton.
  const result = productsRequest.data ?? productsRequest.previousData
  const categories = categoriesRequest.data?.items ?? CATEGORIES
  const activeCount = countActiveFilters(filters)

  /** Changing any filter starts again from page 1. */
  function updateFilters(patch) {
    setSearchParams(buildShopParams({ ...filters, page: 1, ...patch }))
  }

  function clearFilters() {
    setSearchParams(buildShopParams({ ...NO_FILTERS, sort: filters.sort }))
  }

  // After a move to another page of results, continue from the top of the list.
  const shownPage = useRef(filters.page)
  useEffect(() => {
    if (shownPage.current === filters.page) return
    shownPage.current = filters.page
    summaryRef.current.focus()
  }, [filters.page])

  let content
  if (productsRequest.error) {
    content = <ErrorState error={productsRequest.error} onRetry={productsRequest.reload} />
  } else if (result && result.items.length === 0) {
    content =
      result.total > 0 ? (
        <EmptyState icon="box" title="This page is empty">
          <p>There are not that many pages of results.</p>
          <Link to={shopPath({ ...filters, page: 1 })} className="font-bold text-primary underline">
            Go to the first page
          </Link>
        </EmptyState>
      ) : (
        <EmptyState icon="search" title="No products match">
          <p>Try a different search word, or remove a filter to see more.</p>
          {activeCount > 0 && <Button onClick={clearFilters}>Clear all filters</Button>}
        </EmptyState>
      )
  } else {
    content = (
      <ProductGrid
        products={result?.items}
        columns="three"
        placeholders={6}
        busy={productsRequest.loading}
      />
    )
  }

  return (
    <div className="page-container py-6 sm:py-8">
      <Breadcrumbs
        items={
          filters.category
            ? [{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, { label: view.heading }]
            : [{ label: 'Home', to: '/' }, { label: 'Shop' }]
        }
      />
      <div className="mt-3 mb-6 sm:mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight break-words sm:text-4xl">
          {view.heading}
        </h1>
        <p className="mt-2 text-muted">{view.intro}</p>
      </div>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
        <aside
          aria-labelledby="filters-heading"
          className="hidden self-start lg:sticky lg:top-24 lg:block"
        >
          <h2 id="filters-heading" className="sr-only">
            Filters
          </h2>
          <ShopFilters filters={filters} categories={categories} onChange={updateFilters} />
        </aside>

        <section aria-labelledby="results-heading">
          <h2 id="results-heading" className="sr-only">
            Products
          </h2>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <p
              ref={summaryRef}
              tabIndex={-1}
              role="status"
              className="scroll-mt-36 text-sm font-semibold text-muted focus:outline-none"
            >
              {resultSummary(result)}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="lg:hidden"
                onClick={() => setPanelOpen(true)}
              >
                <Icon name="filter" className="size-4" />
                Filters{activeCount > 0 && ` (${activeCount})`}
              </Button>
              <label htmlFor={sortId} className="text-sm font-semibold max-sm:sr-only">
                Sort by
              </label>
              <select
                id={sortId}
                value={filters.sort}
                onChange={(event) => updateFilters({ sort: event.target.value })}
                className="h-9 rounded-control border border-muted bg-white pr-8 pl-3 text-sm font-semibold"
              >
                {SORT_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ActiveFilters filters={filters} onChange={updateFilters} onClear={clearFilters} />
          {content}
          {result && (
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              linkTo={(page) => shopPath({ ...filters, page })}
            />
          )}
        </section>
      </div>

      <SlideOver
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Filters"
        side="left"
        footer={
          <Button fullWidth onClick={() => setPanelOpen(false)}>
            {result ? `Show ${pluralise(result.total, 'product')}` : 'Show products'}
          </Button>
        }
      >
        <ShopFilters filters={filters} categories={categories} onChange={updateFilters} />
      </SlideOver>
    </div>
  )
}
