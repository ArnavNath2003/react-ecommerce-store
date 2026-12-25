import CartLineItem from '../components/cart/CartLineItem'
import CouponForm from '../components/cart/CouponForm'
import OrderSummary from '../components/cart/OrderSummary'
import ShippingNote from '../components/cart/ShippingNote'
import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { usePageMeta } from '../hooks/usePageMeta'
import { pluralise } from '../lib/format'

export default function CartPage() {
  usePageMeta({ title: 'Your cart' })
  const { items, totals } = useCart()
  const { user } = useAuth()

  if (items.length === 0) {
    return (
      <div className="page-container py-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your cart</h1>
        <EmptyState icon="bag" title="Your cart is empty">
          <p>Add something from the shop and it will show up here.</p>
          <ButtonLink to="/shop">Browse the shop</ButtonLink>
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="page-container py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your cart</h1>
      <p className="mt-2 text-muted">{pluralise(totals.itemCount, 'item')}</p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <section aria-label="Items in your cart">
          <ul className="divide-y divide-line rounded-card border border-line bg-white px-4 sm:px-6">
            {items.map((item) => (
              <CartLineItem key={item.product.id} item={item} />
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="summary-heading"
          className="space-y-5 self-start rounded-card border border-line bg-white p-5 sm:p-6 lg:sticky lg:top-24"
        >
          <h2 id="summary-heading" className="text-lg font-extrabold tracking-tight">
            Order summary
          </h2>
          <ShippingNote totals={totals} />
          <CouponForm />
          <OrderSummary totals={totals} />
          <div className="space-y-3">
            <ButtonLink to="/checkout" size="lg" fullWidth>
              {user ? 'Go to checkout' : 'Sign in to check out'}
            </ButtonLink>
            <ButtonLink to="/shop" variant="quiet" fullWidth>
              Continue shopping
            </ButtonLink>
          </div>
          <p className="text-center text-xs text-muted">
            Demo checkout: no payment is taken and nothing is delivered.
          </p>
        </section>
      </div>
    </div>
  )
}
