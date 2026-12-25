import { useId } from 'react'
import { cx } from '../../lib/cx'
import { controlStyles } from './controlStyles'

/**
 * A labelled text input. A hint and an error message are tied to the input with
 * aria-describedby, and an error also sets aria-invalid.
 */
export default function TextField({
  label,
  hint,
  error,
  optional = false,
  className,
  ...inputProps
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : null
  const errorId = error ? `${id}-error` : null

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <input
        id={id}
        aria-required={optional ? undefined : true}
        aria-invalid={error ? true : undefined}
        aria-describedby={cx(hintId, errorId) || undefined}
        className={controlStyles(Boolean(error))}
        {...inputProps}
      />
      {hint && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
