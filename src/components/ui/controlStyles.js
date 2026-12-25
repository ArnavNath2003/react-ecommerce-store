import { cx } from '../../lib/cx'

/** Class names for text inputs and selects. 16px text keeps phones from zooming in on focus. */
export function controlStyles(invalid = false) {
  return cx(
    'block min-h-11 w-full rounded-control border bg-white px-3.5 py-2 text-base text-ink placeholder:text-muted',
    invalid ? 'border-danger' : 'border-muted',
  )
}
