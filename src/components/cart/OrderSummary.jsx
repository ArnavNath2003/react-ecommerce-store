import { formatPrice } from '../../lib/format'

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

/**
 * Subtotal, coupon, shipping and total. `totals` can be the cart's computed totals or a placed
 * order: both carry subtotal, discount, couponCode, shipping and total.
 */
export default function OrderSummary({ totals }) {
  const { subtotal, discount, couponCode, shipping, total } = totals

  return (
    <dl className="space-y-2 text-sm">
      <Row label="Subtotal" value={formatPrice(subtotal)} />
      {discount > 0 && <Row label={`Coupon ${couponCode}`} value={`−${formatPrice(discount)}`} />}
      <Row label="Shipping" value={shipping === 0 ? 'Free' : formatPrice(shipping)} />
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3 text-base">
        <dt className="font-extrabold">Total</dt>
        <dd className="text-lg font-extrabold tabular-nums">{formatPrice(total)}</dd>
      </div>
    </dl>
  )
}
