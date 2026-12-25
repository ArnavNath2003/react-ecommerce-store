import { cx } from '../../lib/cx'

const TONES = {
  Bestseller: 'bg-primary text-white',
  New: 'bg-accent-dark text-white',
}

/** The small label on a product: "Bestseller" or "New". */
export default function Badge({ children, className }) {
  return (
    <span
      className={cx(
        'inline-block rounded-pill px-2.5 py-1 text-xs leading-none font-bold',
        TONES[children] ?? 'bg-ink text-white',
        className,
      )}
    >
      {children}
    </span>
  )
}
