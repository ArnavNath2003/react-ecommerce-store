import { Link } from 'react-router'
import { useCart } from '../../context/CartContext'
import { formatPrice } from '../../lib/format'
import { purchaseLimit, quantityLimitNote } from '../../lib/pricing'
import ProductArt from '../product/ProductArt'
import QuantityStepper from '../ui/QuantityStepper'

/**
 * One line of the cart: picture, name, quantity stepper, line total and a remove button.
 * `onNavigate` runs when a product link is followed, so the cart panel can close itself.
 */
export default function CartLineItem({ item, onNavigate }) {
  const cart = useCart()
  const { product, quantity } = item
  const productPath = `/product/${product.slug}`
  const limitNote = quantityLimitNote(product, quantity)

  return (
    <li className="flex gap-3.5 py-4 sm:gap-4">
      <Link
        to={productPath}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden="true"
        className="shrink-0 self-start overflow-hidden rounded-control border border-line"
      >
        <ProductArt art={product.art} className="block size-20 sm:size-24" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={productPath}
              onClick={onNavigate}
              className="leading-snug font-bold underline-offset-4 hover:underline"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 text-sm text-muted">{formatPrice(product.price)} each</p>
          </div>
          <p className="font-extrabold tabular-nums">{formatPrice(product.price * quantity)}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <QuantityStepper
            compact
            value={quantity}
            max={purchaseLimit(product)}
            onChange={(next) => cart.setQuantity(product.id, next)}
            itemName={product.name}
          />
          <button
            type="button"
            onClick={() => cart.remove(product.id)}
            className="rounded-control text-sm font-semibold text-muted underline underline-offset-4 hover:text-danger"
          >
            Remove <span className="sr-only">{product.name}</span>
          </button>
        </div>
        {limitNote && <p className="text-xs text-muted">{limitNote}</p>}
      </div>
    </li>
  )
}
