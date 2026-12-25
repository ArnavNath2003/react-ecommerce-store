import { useState } from 'react'
import { ApiError, fieldErrors } from '../services/ApiError'

/**
 * State for a validated form.
 *
 * `validate(values)` returns { field: message } for every problem. A field shows its message
 * once the visitor has left it, and every field does after a submit attempt. Submitting an
 * invalid form moves focus to the first field with a problem. If `onSubmit` rejects with an
 * ApiError, its field problems appear under the fields and its message as `formError`.
 */
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues)
  const [touched, setTouched] = useState({})
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const problems = validate(values)
  const errors = {}
  for (const name of Object.keys(values)) {
    const message = (touched[name] && problems[name]) || serverErrors[name]
    if (message) errors[name] = message
  }

  function setValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setServerErrors((current) => {
      if (!(name in current)) return current
      const rest = { ...current }
      delete rest[name]
      return rest
    })
  }

  function handleChange(event) {
    setValue(event.target.name, event.target.value)
  }

  function handleBlur(event) {
    const { name } = event.target
    setTouched((current) => ({ ...current, [name]: true }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)
    setTouched(Object.fromEntries(Object.keys(values).map((name) => [name, true])))

    const firstInvalid = Object.keys(values).find((name) => problems[name])
    if (firstInvalid) {
      event.currentTarget.elements.namedItem(firstInvalid)?.focus()
      return
    }

    setSubmitting(true)
    try {
      await onSubmit(values)
    } catch (error) {
      const byField = fieldErrors(error)
      // Problems with something that is not a field of this form (the cart, a coupon) have
      // no input to sit under, so they join the message at the top.
      const elsewhere = Object.entries(byField)
        .filter(([name, message]) => !(name in values) && message !== error.message)
        .map(([, message]) => message)
      setServerErrors(byField)
      setFormError(
        error instanceof ApiError
          ? [error.message, ...elsewhere].join(' ')
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return {
    values,
    errors,
    formError,
    submitting,
    setValue,
    handleChange,
    handleBlur,
    handleSubmit,
  }
}
