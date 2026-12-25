import ButtonLink from '../components/ui/ButtonLink'
import EmptyState from '../components/ui/EmptyState'
import { usePageMeta } from '../hooks/usePageMeta'

export default function NotFoundPage() {
  usePageMeta({ title: 'Page not found' })

  return (
    <div className="page-container py-8">
      <p className="text-center text-sm font-bold tracking-wide text-muted uppercase">Error 404</p>
      <EmptyState headingLevel={1} icon="search" title="This page does not exist">
        <p>The link may be out of date, or the address may have a typing mistake.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink to="/">Go to the home page</ButtonLink>
          <ButtonLink to="/shop" variant="secondary">
            Browse the shop
          </ButtonLink>
        </div>
      </EmptyState>
    </div>
  )
}
