import { cx } from '../../lib/cx'
import { formatDateTime } from '../../lib/format'
import { STATUS_LABELS, orderTimeline } from '../../lib/orders'
import Icon from '../ui/Icon'

const MARKER_STYLES = {
  done: 'border-primary bg-primary text-white',
  current: 'border-primary bg-white text-primary',
  upcoming: 'border-line bg-white text-transparent',
  cancelled: 'border-danger bg-danger text-white',
}

const STATE_NOTES = {
  current: 'Current step',
  upcoming: 'Not yet',
}

/**
 * The steps of an order from "Placed" to "Delivered" as a vertical list, with the time each
 * step was reached. The step the order is on is marked with aria-current.
 */
export default function OrderTimeline({ order }) {
  const steps = orderTimeline(order)

  return (
    <ol>
      {steps.map(({ status, at, state }, index) => {
        const isLast = index === steps.length - 1
        return (
          <li
            key={status}
            aria-current={state === 'current' ? 'step' : undefined}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className={cx(
                  'absolute top-7 bottom-0 left-3.5 w-0.5 -translate-x-1/2',
                  state === 'done' ? 'bg-primary' : 'bg-line',
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cx(
                'relative grid size-7 shrink-0 place-items-center rounded-pill border-2',
                MARKER_STYLES[state],
              )}
            >
              {state === 'cancelled' ? (
                <Icon name="close" className="size-4" />
              ) : state === 'current' ? (
                <span className="size-2.5 rounded-pill bg-primary" />
              ) : (
                <Icon name="check" className="size-4" />
              )}
            </span>
            <div className="pt-0.5">
              <p className={cx('font-bold', state === 'upcoming' && 'text-muted')}>
                {STATUS_LABELS[status]}
              </p>
              <p className="text-sm text-muted">{at ? formatDateTime(at) : STATE_NOTES[state]}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
