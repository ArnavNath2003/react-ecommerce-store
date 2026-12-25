import { cx } from '../../lib/cx'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'border border-primary bg-white text-primary hover:bg-primary-soft',
  quiet: 'text-primary hover:bg-primary-soft',
  danger: 'border border-danger bg-white text-danger hover:bg-danger hover:text-white',
}

const SIZES = {
  sm: 'min-h-9 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-sm',
  lg: 'min-h-12 px-6 text-base',
}

/** Class names shared by <Button> and <ButtonLink>, so buttons and button-like links match. */
export function buttonStyles({ variant = 'primary', size = 'md', fullWidth = false } = {}) {
  return cx(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full')
}
