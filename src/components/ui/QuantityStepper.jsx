import { cx } from '../../lib/cx'
import Icon from './Icon'

/**
 * Minus and plus buttons around a quantity. The buttons switch off at `min` and `max`, so the
 * quantity cannot leave that range. `itemName` goes into the button labels, which keeps them
 * apart when a page shows several steppers.
 */
export default function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  itemName,
  compact = false,
}) {
  const buttonClass = cx(
    'grid place-items-center rounded-control text-ink hover:bg-primary-soft disabled:cursor-not-allowed disabled:text-muted/60 disabled:hover:bg-transparent',
    compact ? 'size-9' : 'size-11',
  )

  return (
    <div
      role="group"
      aria-label={`Quantity of ${itemName}`}
      className="inline-flex items-center rounded-control border border-muted bg-white"
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease quantity of ${itemName}`}
        className={buttonClass}
      >
        <Icon name="minus" className="size-4" />
      </button>
      <span
        aria-live="polite"
        className={cx(
          'text-center font-bold tabular-nums',
          compact ? 'min-w-7 text-sm' : 'min-w-9',
        )}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase quantity of ${itemName}`}
        className={buttonClass}
      >
        <Icon name="plus" className="size-4" />
      </button>
    </div>
  )
}
