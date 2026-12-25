import { Link } from 'react-router'
import { formatPrice } from '../../lib/format'
import ProductArt from '../product/ProductArt'

/**
 * The lines of a placed order, or of the cart about to be ordered. Each line needs
 * { slug, name, price, quantity, art }, which is the item shape of an order.
 */
export default function OrderItems({ items }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.slug} className="flex items-center gap-3.5 py-3">
          <ProductArt
            art={item.art}
            className="block size-14 shrink-0 rounded-control border border-line"
          />
          <div className="min-w-0 flex-1">
            <Link
              to={`/product/${item.slug}`}
              className="leading-snug font-semibold underline-offset-4 hover:underline"
            >
              {item.name}
            </Link>
            <p className="text-sm text-muted">
              {item.quantity} × {formatPrice(item.price)}
            </p>
          </div>
          <p className="font-bold tabular-nums">{formatPrice(item.price * item.quantity)}</p>
        </li>
      ))}
    </ul>
  )
}
