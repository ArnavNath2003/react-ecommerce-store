import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import StatusPill from '../components/orders/StatusPill'
import ProductArt from '../components/product/ProductArt'
import Pagination from '../components/shop/Pagination'
import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import Skeleton from '../components/ui/Skeleton'
import { useApi } from '../context/ApiContext'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatDate, formatPrice, pluralise } from '../lib/format'
import { normalisePaging } from '../lib/paging'

const ORDERS_PER_PAGE = 5
const THUMBNAILS_SHOWN = 4

function OrderCard({ order }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const hiddenCount = order.items.length - THUMBNAILS_SHOWN

  return (
    <li className="relative rounded-card border border-line bg-white p-4 transition-shadow hover:shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">
            <Link
              to={`/orders/${order.id}`}
              className="underline-offset-4 after:absolute after:inset-0 hover:underline"
            >
              Order {order.orderNumber}
            </Link>
          </h2>
          <p className="text-sm text-muted">
            Placed on {formatDate(order.createdAt)} · {pluralise(itemCount, 'item')}
          </p>
        </div>
        <StatusPill status={order.status} />
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <ul className="flex gap-2" aria-label="Products in this order">
          {order.items.slice(0, THUMBNAILS_SHOWN).map((item) => (
            <li key={item.slug}>
              <ProductArt
                art={item.art}
                label={item.name}
                className="block size-12 rounded-control border border-line sm:size-14"
              />
            </li>
          ))}
          {hiddenCount > 0 && (
            <li className="grid size-12 place-items-center rounded-control bg-cream text-sm font-bold sm:size-14">
              +{hiddenCount} <span className="sr-only">more</span>
            </li>
          )}
        </ul>
        <p className="text-lg font-extrabold tabular-nums">{formatPrice(order.total)}</p>
      </div>
    </li>
  )
}

export default function OrdersPage() {
  usePageMeta({ title: 'Your orders' })
  const api = useApi()
  const [searchParams] = useSearchParams()
  const { page } = normalisePaging({ page: searchParams.get('page') })
  const loadOrders = useCallback(
    () => api.listOrders({ page, limit: ORDERS_PER_PAGE }),
    [api, page],
  )
  const { data, error, reload } = useAsync(loadOrders)

  let content
  if (error) {
    content = <ErrorState error={error} onRetry={reload} />
  } else if (!data) {
    content = (
      <div className="space-y-4" aria-busy="true">
        <span className="sr-only">Loading your orders</span>
        <Skeleton className="h-36 w-full rounded-card" />
        <Skeleton className="h-36 w-full rounded-card" />
      </div>
    )
  } else if (data.total === 0) {
    content = (
      <EmptyState icon="box" title="No orders yet">
        <p>When you place an order it will be listed here with its status.</p>
        <ButtonLink to="/shop">Browse the shop</ButtonLink>
      </EmptyState>
    )
  } else if (data.items.length === 0) {
    // A page number past the end, from an old link or a hand-edited address.
    content = (
      <EmptyState icon="box" title="This page is empty">
        <p>There are not that many pages of orders.</p>
        <ButtonLink to="/orders">Go to the first page</ButtonLink>
      </EmptyState>
    )
  } else {
    content = (
      <>
        <ul className="space-y-4">
          {data.items.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </ul>
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          linkTo={(target) => (target > 1 ? `/orders?page=${target}` : '/orders')}
        />
      </>
    )
  }

  return (
    <div className="page-container max-w-3xl py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your orders</h1>
      <p className="mt-2 mb-6 text-muted">Newest first.</p>
      {content}
    </div>
  )
}
