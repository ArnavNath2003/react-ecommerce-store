import Button from './Button'
import Icon from './Icon'

/**
 * Shown when loading data failed. The button runs the same request again.
 * Pass headingLevel={1} when the message replaces the whole page.
 */
export default function ErrorState({ error, onRetry, headingLevel = 2 }) {
  const Heading = `h${headingLevel}`
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center px-4 py-12 text-center"
    >
      <span className="grid size-16 place-items-center rounded-pill bg-danger/10 text-danger">
        <Icon name="alert" className="size-7" />
      </span>
      <Heading className="mt-5 text-xl font-extrabold tracking-tight">This did not load</Heading>
      <p className="mt-2 text-muted">{error.message}</p>
      <Button variant="secondary" className="mt-5" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
