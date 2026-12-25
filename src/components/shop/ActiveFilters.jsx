import { categoryName } from '../../lib/categories'
import { formatPrice } from '../../lib/format'
import Icon from '../ui/Icon'

function priceLabel({ minPrice, maxPrice }) {
  if (minPrice !== null && maxPrice !== null) {
    return `${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`
  }
  return minPrice !== null ? `From ${formatPrice(minPrice)}` : `Up to ${formatPrice(maxPrice)}`
}

/** Each filter that is switched on, paired with the change that switches it off again. */
function activeChips(filters) {
  const hasPrice = filters.minPrice !== null || filters.maxPrice !== null
  return [
    filters.search && { label: `Search: ${filters.search}`, remove: { search: '' } },
    filters.category && { label: categoryName(filters.category), remove: { category: '' } },
    hasPrice && { label: priceLabel(filters), remove: { minPrice: null, maxPrice: null } },
    filters.inStock && { label: 'In stock only', remove: { inStock: false } },
  ].filter(Boolean)
}

/** The filters in use as removable chips, so they stay visible when the filter panel is shut. */
export default function ActiveFilters({ filters, onChange, onClear }) {
  const chips = activeChips(filters)
  if (chips.length === 0) return null

  return (
    <ul aria-label="Active filters" className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map(({ label, remove }) => (
        <li key={label}>
          <button
            type="button"
            onClick={() => onChange(remove)}
            aria-label={`Remove filter: ${label}`}
            className="flex min-h-9 items-center gap-1.5 rounded-pill border border-primary bg-primary-soft py-1 pr-2.5 pl-3.5 text-sm font-semibold text-primary-dark hover:bg-white"
          >
            <span className="max-w-48 truncate">{label}</span>
            <Icon name="close" className="size-4 shrink-0" />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={onClear}
          className="min-h-9 rounded-control px-2 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
        >
          Clear all
        </button>
      </li>
    </ul>
  )
}
