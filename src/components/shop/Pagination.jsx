import { Link } from 'react-router'
import { cx } from '../../lib/cx'
import Icon from '../ui/Icon'

const MAX_NUMBERED_PAGES = 7

const cellClass =
  'grid h-10 min-w-10 place-items-center rounded-control px-3 text-sm font-semibold tabular-nums'

function StepLink({ to, label, icon, iconFirst = false }) {
  const content = (
    <>
      {iconFirst && <Icon name={icon} className="size-4" />}
      <span className="sr-only sm:not-sr-only">{label}</span>
      {!iconFirst && <Icon name={icon} className="size-4" />}
    </>
  )
  const className = cx(cellClass, 'grid-flow-col gap-1 border border-line bg-white')

  return to ? (
    <Link to={to} className={cx(className, 'hover:border-muted')}>
      {content}
    </Link>
  ) : (
    <span aria-disabled="true" className={cx(className, 'text-muted/70')}>
      {content}
    </span>
  )
}

/**
 * Previous, page numbers, next. Every entry is a real link built by `linkTo(page)`, so pages
 * can be opened in a new tab and the back button walks through them.
 */
export default function Pagination({ page, totalPages, linkTo }) {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-1.5">
      <StepLink
        to={page > 1 ? linkTo(page - 1) : null}
        label="Previous"
        icon="chevronLeft"
        iconFirst
      />
      {totalPages <= MAX_NUMBERED_PAGES ? (
        <ul className="flex gap-1.5">
          {pages.map((number) => (
            <li key={number}>
              <Link
                to={linkTo(number)}
                aria-label={`Page ${number}`}
                aria-current={number === page ? 'page' : undefined}
                className={cx(
                  cellClass,
                  number === page
                    ? 'bg-primary text-white'
                    : 'border border-line bg-white hover:border-muted',
                )}
              >
                {number}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-2 text-sm font-semibold">
          Page {page} of {totalPages}
        </p>
      )}
      <StepLink to={page < totalPages ? linkTo(page + 1) : null} label="Next" icon="chevronRight" />
    </nav>
  )
}
