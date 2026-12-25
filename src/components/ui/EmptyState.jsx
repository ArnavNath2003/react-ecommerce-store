import Icon from './Icon'

/**
 * A friendly "nothing here" message with an icon and, usually, a way forward as children.
 * When the message is the whole page (404, unknown product), pass headingLevel={1} so the page
 * still has its one main heading.
 */
export default function EmptyState({ icon, title, headingLevel = 2, children }) {
  const Heading = `h${headingLevel}`
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-pill bg-primary-soft text-primary">
        <Icon name={icon} className="size-7" />
      </span>
      <Heading className="mt-5 text-xl font-extrabold tracking-tight">{title}</Heading>
      <div className="mt-2 flex flex-col items-center gap-5 text-muted">{children}</div>
    </div>
  )
}
