import { useApi } from '../../context/ApiContext'
import Alert from '../ui/Alert'

/**
 * The frame shared by the sign-in and register pages: a narrow card with a heading, the form,
 * and a plain statement of what kind of account this is.
 */
export default function AuthShell({ title, intro, children, footer }) {
  const api = useApi()

  return (
    <div className="page-container py-8 sm:py-12">
      <div className="mx-auto max-w-md">
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted">{intro}</p>

        <div className="mt-6 rounded-card border border-line bg-white p-5 sm:p-7">{children}</div>

        <Alert tone="info" className="mt-4">
          {api.mode === 'local'
            ? 'Demo accounts only: they are saved in this browser, with the password kept as a salted SHA-256 hash. That is not real security, so please do not use a password you use anywhere else.'
            : 'Demo accounts only: please do not use a password you use anywhere else.'}
        </Alert>

        <p className="mt-6 text-center text-sm">{footer}</p>
      </div>
    </div>
  )
}
