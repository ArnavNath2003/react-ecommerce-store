import { cx } from '../../lib/cx'
import { stockState } from '../../lib/pricing'

const DOT_COLOURS = { in: 'bg-success', low: 'bg-warning', out: 'bg-danger' }

function stockText(product, state) {
  if (state === 'out') return 'Out of stock'
  if (state === 'low') return `Low stock: only ${product.stock} left`
  return 'In stock'
}

/**
 * The stock state in words, with a coloured dot beside it. The text carries the meaning, so
 * the message does not depend on telling the colours apart.
 */
export default function StockNote({ product, className }) {
  const state = stockState(product)

  return (
    <p className={cx('flex items-center gap-2 text-sm font-semibold', className)}>
      <span className={cx('size-2 shrink-0 rounded-pill', DOT_COLOURS[state])} aria-hidden="true" />
      {stockText(product, state)}
    </p>
  )
}
