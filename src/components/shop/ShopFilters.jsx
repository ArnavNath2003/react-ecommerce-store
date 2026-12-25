import { useId, useState } from 'react'
import Button from '../ui/Button'
import { controlStyles } from '../ui/controlStyles'

const legendClass = 'text-sm font-bold tracking-wide uppercase'

/** '' means "no bound" (null); digits are a price; anything else is not a price (undefined). */
function readPrice(text) {
  const trimmed = text.trim()
  if (trimmed === '') return null
  return /^\d+$/.test(trimmed) ? Number(trimmed) : undefined
}

/**
 * The two price boxes keep what is typed in local state and only change the filters when
 * "Apply" is pressed, so that half-typed numbers do not reload the list.
 */
function PriceRange({ minPrice, maxPrice, onApply }) {
  const id = useId()
  const [minText, setMinText] = useState(minPrice === null ? '' : String(minPrice))
  const [maxText, setMaxText] = useState(maxPrice === null ? '' : String(maxPrice))
  const [error, setError] = useState(null)

  function handleSubmit(event) {
    event.preventDefault()
    const nextMin = readPrice(minText)
    const nextMax = readPrice(maxText)
    if (nextMin === undefined || nextMax === undefined) {
      setError('Use whole rupees, like 500.')
    } else if (nextMin !== null && nextMax !== null && nextMin > nextMax) {
      setError('The minimum is above the maximum.')
    } else {
      setError(null)
      onApply({ minPrice: nextMin, maxPrice: nextMax })
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset>
        <legend className={legendClass}>Price (₹)</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`${id}-min`} className="mb-1 block text-sm text-muted">
              Minimum
            </label>
            <input
              id={`${id}-min`}
              name="minPrice"
              inputMode="numeric"
              value={minText}
              onChange={(event) => setMinText(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className={controlStyles(Boolean(error))}
            />
          </div>
          <div>
            <label htmlFor={`${id}-max`} className="mb-1 block text-sm text-muted">
              Maximum
            </label>
            <input
              id={`${id}-max`}
              name="maxPrice"
              inputMode="numeric"
              value={maxText}
              onChange={(event) => setMaxText(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className={controlStyles(Boolean(error))}
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="col-span-2">
            Apply price range
          </Button>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </fieldset>
    </form>
  )
}

/**
 * The shop's filter controls: category, price range and stock. It holds no filter state of
 * its own. `filters` comes from the URL and `onChange(patch)` writes back to it, which is why
 * the sidebar and the phone panel can both show this component and always agree.
 */
export default function ShopFilters({ filters, categories, onChange }) {
  const groupName = useId()
  const options = [{ slug: '', name: 'All products' }, ...categories]

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className={legendClass}>Category</legend>
        <div className="mt-2">
          {options.map((category) => (
            <label
              key={category.slug}
              className="flex min-h-10 items-center gap-3 rounded-control px-1 text-sm font-medium"
            >
              <input
                type="radio"
                name={groupName}
                value={category.slug}
                checked={filters.category === category.slug}
                onChange={() => onChange({ category: category.slug })}
                className="size-4 shrink-0"
              />
              <span className="flex-1">{category.name}</span>
              {category.productCount !== undefined && (
                <span className="text-muted tabular-nums" aria-hidden="true">
                  {category.productCount}
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>

      <PriceRange
        key={`${filters.minPrice}-${filters.maxPrice}`}
        minPrice={filters.minPrice}
        maxPrice={filters.maxPrice}
        onApply={onChange}
      />

      <fieldset>
        <legend className={legendClass}>Availability</legend>
        <label className="mt-2 flex min-h-10 items-center gap-3 rounded-control px-1 text-sm font-medium">
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(event) => onChange({ inStock: event.target.checked })}
            className="size-4 shrink-0"
          />
          In stock only
        </label>
      </fieldset>
    </div>
  )
}
