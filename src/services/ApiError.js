/** HTTP status for each error code of the API contract. */
const STATUS_BY_CODE = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  OUT_OF_STOCK: 409,
  RATE_LIMITED: 429,
  INTERNAL: 500,
}

const CODE_BY_STATUS = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
}

/**
 * The one error type the data layer throws, whichever adapter is in use. `code` is a code
 * from the API contract, or NETWORK when the server could not be reached at all.
 * `details` lists field problems as [{ field, message }].
 */
export class ApiError extends Error {
  constructor(code, message, { status = STATUS_BY_CODE[code] ?? null, details = [] } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

/** The contract code for a response that carried no error body. */
export function codeForStatus(status) {
  return CODE_BY_STATUS[status] ?? 'INTERNAL'
}

/**
 * Field problems of an error as { field: message }, ready to show under form inputs.
 * A nested name such as "shippingAddress.pincode" is filed under its last part.
 */
export function fieldErrors(error) {
  if (!(error instanceof ApiError)) return {}
  return Object.fromEntries(
    error.details
      .filter((detail) => detail.field)
      .map(({ field, message }) => [field.split('.').pop(), message]),
  )
}
