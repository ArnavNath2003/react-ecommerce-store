import { Link } from 'react-router'
import { cx } from '../../lib/cx'
import { buttonStyles } from './buttonStyles'

/** A router link that looks like a button, for navigation that should stand out. */
export default function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  children,
  ...linkProps
}) {
  return (
    <Link className={cx(buttonStyles({ variant, size, fullWidth }), className)} {...linkProps}>
      {children}
    </Link>
  )
}
