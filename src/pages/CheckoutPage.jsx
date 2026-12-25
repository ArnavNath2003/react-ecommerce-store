import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import OrderSummary from '../components/cart/OrderSummary'
import OrderItems from '../components/orders/OrderItems'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import SelectField from '../components/ui/SelectField'
import TextField from '../components/ui/TextField'
import { useApi } from '../context/ApiContext'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { INDIAN_STATES } from '../data/indianStates'
import { useCartSync } from '../hooks/useCartSync'
import { useForm } from '../hooks/useForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatPrice } from '../lib/format'
import { cleanAddress, validateAddress } from '../lib/validation'

const sectionClass = 'rounded-card border border-line bg-white p-5 sm:p-6'
const headingClass = 'text-lg font-extrabold tracking-tight'

export default function CheckoutPage() {
  usePageMeta({ title: 'Checkout' })
  useCartSync()
  const api = useApi()
  const { user } = useAuth()
  const cart = useCart()
  const [placedOrderId, setPlacedOrderId] = useState(null)

  const form = useForm({
    initialValues: {
      fullName: user.name,
      phone: '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
    },
    validate: validateAddress,
    async onSubmit(values) {
      const { order } = await api.placeOrder({
        items: cart.items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        shippingAddress: cleanAddress(values),
        couponCode: cart.couponCode,
      })
      setPlacedOrderId(order.id)
      cart.clear()
    },
  })

  // Checked before the empty-cart case, because placing the order is what empties the cart.
  if (placedOrderId) return <Navigate to={`/orders/${placedOrderId}/confirmation`} replace />

  if (cart.items.length === 0) {
    return (
      <div className="page-container py-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Checkout</h1>
        <EmptyState icon="bag" title="There is nothing to check out">
          <p>Your cart is empty. Add a product first.</p>
          <ButtonLink to="/shop">Browse the shop</ButtonLink>
        </EmptyState>
      </div>
    )
  }

  const field = (name) => ({
    name,
    value: form.values[name],
    error: form.errors[name],
    onChange: form.handleChange,
    onBlur: form.handleBlur,
  })
  const orderLines = cart.items.map(({ product, quantity }) => ({ ...product, quantity }))

  return (
    <div className="page-container py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Checkout</h1>
      <p className="mt-2 break-words text-muted">Signed in as {user.email}</p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
        <form onSubmit={form.handleSubmit} noValidate className="space-y-6">
          {form.formError && <Alert>{form.formError}</Alert>}

          <section aria-labelledby="address-heading" className={sectionClass}>
            <h2 id="address-heading" className={headingClass}>
              1. Delivery address
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <TextField
                label="Full name"
                autoComplete="name"
                className="sm:col-span-2"
                {...field('fullName')}
              />
              <TextField
                label="Phone number"
                hint="10 digits, without the country code."
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                {...field('phone')}
              />
              <TextField
                label="Pincode"
                hint="6 digits."
                inputMode="numeric"
                autoComplete="postal-code"
                {...field('pincode')}
              />
              <TextField
                label="House number and street"
                autoComplete="address-line1"
                className="sm:col-span-2"
                {...field('line1')}
              />
              <TextField
                label="Area or landmark"
                optional
                autoComplete="address-line2"
                className="sm:col-span-2"
                {...field('line2')}
              />
              <TextField label="City" autoComplete="address-level2" {...field('city')} />
              <SelectField label="State" autoComplete="address-level1" {...field('state')}>
                <option value="">Choose a state</option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </SelectField>
            </div>
          </section>

          <section aria-labelledby="payment-heading" className={sectionClass}>
            <h2 id="payment-heading" className={headingClass}>
              2. Payment
            </h2>
            <label className="mt-4 flex gap-3.5 rounded-control border-2 border-primary bg-primary-soft/50 p-4">
              <input
                type="radio"
                name="paymentMethod"
                value="pay-on-delivery"
                defaultChecked
                className="mt-1 size-4 shrink-0"
              />
              <span>
                <span className="block font-bold">Pay on delivery (demo)</span>
                <span className="mt-0.5 block text-sm text-ink/80">
                  This is the only option, and it is a stand-in: the shop never asks for card or
                  bank details, nothing is charged and nothing is delivered.
                </span>
              </span>
            </label>
          </section>

          <Button type="submit" size="lg" fullWidth disabled={form.submitting}>
            {form.submitting
              ? 'Placing your order…'
              : `Place order · ${formatPrice(cart.totals.total)}`}
          </Button>
        </form>

        <section
          aria-labelledby="summary-heading"
          className={`${sectionClass} self-start lg:sticky lg:top-24`}
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="summary-heading" className={headingClass}>
              Order summary
            </h2>
            <Link
              to="/cart"
              className="text-sm font-bold text-primary underline underline-offset-4"
            >
              Edit cart
            </Link>
          </div>
          <div className="mt-2">
            <OrderItems items={orderLines} />
          </div>
          <div className="mt-2 border-t border-line pt-4">
            <OrderSummary totals={cart.totals} />
          </div>
        </section>
      </div>
    </div>
  )
}
