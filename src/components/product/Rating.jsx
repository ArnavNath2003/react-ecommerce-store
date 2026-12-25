import Icon from '../ui/Icon'

/**
 * The average rating and how many ratings it is based on. The detailed form, used on the
 * product page, spells out that these numbers are sample data.
 */
export default function Rating({ rating, count, detailed = false }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted">
      <Icon name="star" className="size-4 shrink-0 text-warning" />
      <span className="font-bold text-ink">{rating.toFixed(1)}</span>
      {detailed ? (
        <span>out of 5 · {count} ratings (sample data)</span>
      ) : (
        <>
          <span aria-hidden="true">({count})</span>
          <span className="sr-only">out of 5, from {count} ratings</span>
        </>
      )}
    </p>
  )
}
