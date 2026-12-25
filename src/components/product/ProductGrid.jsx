import { cx } from '../../lib/cx'
import Skeleton from '../ui/Skeleton'
import ProductCard from './ProductCard'

const COLUMNS = {
  three: 'grid-cols-2 md:grid-cols-3',
  four: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="space-y-2.5 p-3 sm:p-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  )
}

/**
 * A responsive grid of product cards. While `products` is undefined it shows `placeholders`
 * skeleton cards of the same size, so the page does not jump when the data arrives. `busy`
 * marks a grid that still shows the previous products while newer ones load.
 */
export default function ProductGrid({
  products,
  columns = 'four',
  placeholders = 4,
  busy = false,
  className,
}) {
  return (
    <ul
      aria-busy={busy || !products ? true : undefined}
      className={cx(
        'grid gap-3 transition-opacity sm:gap-5',
        COLUMNS[columns],
        busy && products && 'opacity-50',
        className,
      )}
    >
      {products
        ? products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))
        : Array.from({ length: placeholders }, (_, index) => (
            <li key={index} aria-hidden="true">
              <CardSkeleton />
            </li>
          ))}
    </ul>
  )
}
