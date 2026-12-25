import { useCallback } from 'react'
import { useParams } from 'react-router'
import OrderSummary from '../components/cart/OrderSummary'
import AddressBlock from '../components/orders/AddressBlock'
import OrderItems from '../components/orders/OrderItems'
import ButtonLink from '../components/ui/ButtonLink'
import ErrorState from '../components/ui/ErrorState'
import Icon from '../components/ui/Icon'
import Skeleton from '../components/ui/Skeleton'
import { useApi } from '../context/ApiContext'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { pluralise } from '../lib/format'

export default function OrderConfirmationPage() {
  usePageMeta({ title: 'Order placed' })
  const { id } = useParams()
  const api = useApi()
  const loadOrder = useCallback(() => api.getOrder(id), [api, id])
  const { data, error, reload } = useAsync(loadOrder)

  if (error) return <ErrorState headingLevel={1} error={error} onRetry={reload} />
  if (!data) {
    return (
      <div className="page-container max-w-3xl space-y-4 py-10" aria-busy="true">
        <span className="sr-only">Loading your order</span>
        <Skeleton className="mx-auto size-16 rounded-pill" />
        <Skeleton className="mx-auto h-9 w-72" />
        <Skeleton className="h-64 w-full rounded-card" />
      </div>
    )
  }

  const { order } = data
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="page-container max-w-3xl py-8 sm:py-12">
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-pill bg-success text-white">
          <Icon name="check" className="size-8" />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Thank you. Your order is placed.
        </h1>
        <p className="mt-3 text-lg">
          Order number <strong className="font-extrabold">{order.orderNumber}</strong>
        </p>
        <p className="mx-auto mt-2 max-w-md text-muted">
          This is a demo store, so nothing has been charged and nothing will be delivered.
        </p>
      </div>

      <div className="mt-8 rounded-card border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold tracking-tight">Delivery address</h2>
        <div className="mt-3">
          <AddressBlock address={order.shippingAddress} />
        </div>
        <h2 className="mt-6 border-t border-line pt-5 text-lg font-extrabold tracking-tight">
          {pluralise(itemCount, 'item')}
        </h2>
        <OrderItems items={order.items} />
        <div className="border-t border-line pt-4">
          <OrderSummary totals={order} />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <ButtonLink to={`/orders/${order.id}`} size="lg">
          Track this order
        </ButtonLink>
        <ButtonLink to="/shop" size="lg" variant="secondary">
          Continue shopping
        </ButtonLink>
      </div>
    </div>
  )
}
