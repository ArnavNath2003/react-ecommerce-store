import brand from '../../data/brand.json'
import { formatPrice } from '../../lib/format'
import Icon from '../ui/Icon'

const { freeShippingOver } = brand.rules

/** Tells the shopper how far the cart is from free shipping, with a bar that fills up. */
export default function ShippingNote({ totals }) {
  const { amountToFreeShipping } = totals
  const reached = amountToFreeShipping === 0
  const progress = Math.round(((freeShippingOver - amountToFreeShipping) / freeShippingOver) * 100)

  return (
    <div className="rounded-control bg-primary-soft px-3.5 py-3 text-sm">
      <p className="flex items-center gap-2 font-semibold text-primary-dark">
        <Icon name="truck" className="size-5 shrink-0" />
        {reached
          ? 'This order ships free.'
          : `Add ${formatPrice(amountToFreeShipping)} more for free shipping.`}
      </p>
      {!reached && (
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-pill bg-white" aria-hidden="true">
          <div className="h-full rounded-pill bg-primary" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  )
}
