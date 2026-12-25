import { cx } from '../../lib/cx'
import { buttonStyles } from './buttonStyles'

export default function Button({
  variant,
  size,
  fullWidth,
  type = 'button',
  className,
  children,
  ...buttonProps
}) {
  return (
    <button
      type={type}
      className={cx(buttonStyles({ variant, size, fullWidth }), className)}
      {...buttonProps}
    >
      {children}
    </button>
  )
}
