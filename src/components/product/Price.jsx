import { cx } from '../../lib/cx'
import { formatPrice } from '../../lib/format'
import { discountPercent } from '../../lib/pricing'

/** The price, with the crossed-out compare-at price and the percentage saved when there is one. */
export default function Price({ product, large = false }) {
  const saving = discountPercent(product)

  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={cx('font-extrabold', large ? 'text-3xl tracking-tight' : 'text-base')}>
        {formatPrice(product.price)}
      </span>
      {saving > 0 && (
        <>
          <s className={cx('text-muted', large ? 'text-lg' : 'text-sm')}>
            <span className="sr-only">Was </span>
            {formatPrice(product.compareAtPrice)}
          </s>
          <span className={cx('font-bold text-accent-dark', large ? 'text-base' : 'text-sm')}>
            {saving}% off
          </span>
        </>
      )}
    </p>
  )
}
