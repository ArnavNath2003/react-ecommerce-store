import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import OrderSummary from '../components/cart/OrderSummary'
import AddressBlock from '../components/orders/AddressBlock'
import OrderItems from '../components/orders/OrderItems'
import OrderTimeline from '../components/orders/OrderTimeline'
import StatusPill from '../components/orders/StatusPill'
import Alert from '../components/ui/Alert'
import Breadcrumbs from '../components/ui/Breadcrumbs'
import Button from '../components/ui/Button'
import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import Skeleton from '../components/ui/Skeleton'
import { useApi } from '../context/ApiContext'
import { useToast } from '../context/ToastContext'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatDate } from '../lib/format'
import { canCancel } from '../lib/orders'

const sectionClass = 'rounded-card border border-line bg-white p-5 sm:p-6'
const headingClass = 'text-lg font-extrabold tracking-tight'

/** "Cancel order" asks once more before it acts, because cancelling cannot be undone. */
function CancelOrder({ order, onCancelled }) {
  const api = useApi()
  const { notify } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState(null)

  async function cancel() {
    setWorking(true)
    setError(null)
    try {
      const { order: cancelled } = await api.cancelOrder(order.id)
      notify({ message: `Order ${cancelled.orderNumber} is cancelled.` })
      onCancelled(cancelled)
    } catch (failure) {
      setError(failure.message)
      setWorking(false)
    }
  }

  return (
    <section aria-labelledby="cancel-heading" className={sectionClass}>
      <h2 id="cancel-heading" className={headingClass}>
        Changed your mind?
      </h2>
      <p className="mt-1.5 text-sm text-muted">
        You can cancel this order until it has been shipped. The items go back into stock.
      </p>
      {error && <Alert className="mt-4">{error}</Alert>}
      <div className="mt-4 flex flex-wrap gap-3">
        {confirming ? (
          <>
            <Button variant="danger" disabled={working} onClick={cancel}>
              {working ? 'Cancelling…' : 'Yes, cancel the order'}
            </Button>
            <Button variant="quiet" disabled={working} onClick={() => setConfirming(false)}>
              Keep the order
            </Button>
          </>
        ) : (
          <Button variant="danger" onClick={() => setConfirming(true)}>
            Cancel order
          </Button>
        )}
      </div>
    </section>
  )
}

export default function OrderPage() {
  const { id } = useParams()
  const api = useApi()
  const loadOrder = useCallback(() => api.getOrder(id), [api, id])
  const { data, error, reload } = useAsync(loadOrder)
  // Cancelling answers with the updated order, which replaces the loaded one without a reload.
  const [cancelled, setCancelled] = useState(null)
  const order = cancelled?.id === id ? cancelled : data?.order
  const notFound = error?.code === 'NOT_FOUND'

  usePageMeta({
    title: order ? `Order ${order.orderNumber}` : notFound ? 'Order not found' : 'Your order',
  })

  if (notFound) {
    return (
      <EmptyState headingLevel={1} icon="box" title="We could not find that order">
        <p>It may belong to another account, or the link may be wrong.</p>
        <ButtonLink to="/orders">See your orders</ButtonLink>
      </EmptyState>
    )
  }
  if (error) return <ErrorState headingLevel={1} error={error} onRetry={reload} />
  if (!order) {
    return (
      <div className="page-container max-w-5xl space-y-5 py-8" aria-busy="true">
        <span className="sr-only">Loading your order</span>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-72 w-full rounded-card" />
      </div>
    )
  }

  return (
    <div className="page-container max-w-5xl py-6 sm:py-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Your orders', to: '/orders' },
          { label: order.orderNumber },
        ]}
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Order {order.orderNumber}
        </h1>
        <StatusPill status={order.status} />
      </div>
      <p className="mt-2 text-muted">Placed on {formatDate(order.createdAt)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <section aria-labelledby="items-heading" className={sectionClass}>
            <h2 id="items-heading" className={headingClass}>
              Items
            </h2>
            <div className="mt-2">
              <OrderItems items={order.items} />
            </div>
            <div className="mt-2 border-t border-line pt-4">
              <OrderSummary totals={order} />
            </div>
          </section>

          <section aria-labelledby="address-heading" className={sectionClass}>
            <h2 id="address-heading" className={headingClass}>
              Delivery address
            </h2>
            <div className="mt-3">
              <AddressBlock address={order.shippingAddress} />
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section aria-labelledby="status-heading" className={sectionClass}>
            <h2 id="status-heading" className={headingClass}>
              Status
            </h2>
            <div className="mt-4">
              <OrderTimeline order={order} />
            </div>
            {api.mode === 'local' && order.status === 'placed' && (
              <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
                In this local demo no one packs or ships orders, so the status stays at “Placed”.
              </p>
            )}
          </section>

          {canCancel(order) && <CancelOrder order={order} onCancelled={setCancelled} />}
        </div>
      </div>
    </div>
  )
}
