import { useId } from 'react'
import { controlStyles } from './controlStyles'

/** A labelled <select> with the same look and error handling as TextField. */
export default function SelectField({ label, error, className, children, ...selectProps }) {
  const id = useId()
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={controlStyles(Boolean(error))}
        {...selectProps}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
