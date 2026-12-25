import { cx } from '../../lib/cx'
import { STATUS_LABELS } from '../../lib/orders'

const TONES = {
  placed: 'bg-primary-soft text-primary-dark',
  packed: 'bg-sand text-ink',
  shipped: 'bg-sand text-ink',
  delivered: 'bg-success text-white',
  cancelled: 'bg-danger/10 text-danger',
}

/** An order's status as a small coloured label. */
export default function StatusPill({ status }) {
  return (
    <span
      className={cx(
        'inline-block rounded-pill px-3 py-1 text-xs leading-none font-bold',
        TONES[status],
      )}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}
