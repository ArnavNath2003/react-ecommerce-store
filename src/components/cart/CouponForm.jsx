import { useId, useState } from 'react'
import { useCart } from '../../context/CartContext'
import brand from '../../data/brand.json'
import Button from '../ui/Button'
import { controlStyles } from '../ui/controlStyles'

const DEMO_COUPON = brand.rules.coupons[0]

/** Applies a coupon code to the cart, or shows the applied one with a way to remove it. */
export default function CouponForm() {
  const cart = useCart()
  const inputId = useId()
  const [code, setCode] = useState('')
  const [rejected, setRejected] = useState(false)

  if (cart.couponCode) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-control border border-line bg-white px-3.5 py-2.5 text-sm">
        <p>
          <span className="font-bold">{cart.couponCode}</span> applied
        </p>
        <button
          type="button"
          onClick={cart.removeCoupon}
          className="font-semibold text-muted underline underline-offset-4 hover:text-danger"
        >
          Remove <span className="sr-only">coupon</span>
        </button>
      </div>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    const accepted = cart.applyCoupon(code)
    setRejected(!accepted)
    if (accepted) setCode('')
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold">
        Coupon code
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          name="coupon"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setRejected(false)
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck="false"
          aria-invalid={rejected ? true : undefined}
          aria-describedby={`${inputId}-help`}
          className={controlStyles(rejected)}
        />
        <Button type="submit" variant="secondary" disabled={code.trim() === ''}>
          Apply
        </Button>
      </div>
      <p id={`${inputId}-help`} className="mt-1.5 text-sm" aria-live="polite">
        {rejected ? (
          <span className="font-medium text-danger">That code is not valid.</span>
        ) : (
          <span className="text-muted">
            Try {DEMO_COUPON.code}: {DEMO_COUPON.description.toLowerCase()}.
          </span>
        )}
      </p>
    </form>
  )
}
