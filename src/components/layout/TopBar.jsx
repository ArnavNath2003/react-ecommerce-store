import brand from '../../data/brand.json'
import { formatPrice } from '../../lib/format'

const { freeShippingOver, coupons } = brand.rules

/** The thin strip above the header: it says this is a demo and repeats the shop's two offers. */
export default function TopBar() {
  return (
    <div className="bg-primary-dark text-cream">
      <div className="page-container flex items-center justify-center gap-x-6 py-2 text-center text-xs font-medium sm:text-sm md:justify-between">
        <p>Demo store: no real orders or payments.</p>
        <p className="hidden md:block">
          Free shipping from {formatPrice(freeShippingOver)} · {coupons[0].value}% off with code{' '}
          {coupons[0].code}
        </p>
      </div>
    </div>
  )
}
