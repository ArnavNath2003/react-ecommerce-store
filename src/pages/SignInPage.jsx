import { Link, Navigate, useSearchParams } from 'react-router'
import AuthShell from '../components/auth/AuthShell'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import TextField from '../components/ui/TextField'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import brand from '../data/brand.json'
import { useForm } from '../hooks/useForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { authPath, safeNextPath } from '../lib/authRedirect'
import { validateSignIn } from '../lib/validation'

const DEMO_CUSTOMER = brand.demoUsers.find((user) => user.role === 'customer')

export default function SignInPage() {
  usePageMeta({ title: 'Sign in' })
  const { user, signIn } = useAuth()
  const { notify } = useToast()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: validateSignIn,
    async onSubmit(values) {
      const signedIn = await signIn(values)
      notify({ message: `Signed in as ${signedIn.name}.` })
    },
  })

  // Covers both a fresh sign-in and a visit by someone who is signed in already.
  if (user) return <Navigate to={next} replace />

  function fillDemoAccount() {
    form.setValue('email', DEMO_CUSTOMER.email)
    form.setValue('password', DEMO_CUSTOMER.password)
  }

  return (
    <AuthShell
      title="Sign in"
      intro={
        next === '/'
          ? 'Sign in to check out and to see your orders.'
          : 'Sign in to continue. You will go straight back to where you were.'
      }
      footer={
        <>
          New here?{' '}
          <Link to={authPath('/register', next)} className="font-bold text-primary underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-5">
        {form.formError && <Alert>{form.formError}</Alert>}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.values.email}
          error={form.errors.email}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.values.password}
          error={form.errors.password}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
        />
        <Button type="submit" size="lg" fullWidth disabled={form.submitting}>
          {form.submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 rounded-control bg-cream p-4 text-sm">
        <p className="font-bold">Demo customer account</p>
        <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
          <dt className="text-muted">Email</dt>
          <dd className="font-medium break-all">{DEMO_CUSTOMER.email}</dd>
          <dt className="text-muted">Password</dt>
          <dd className="font-medium">{DEMO_CUSTOMER.password}</dd>
        </dl>
        <Button variant="secondary" size="sm" className="mt-3" onClick={fillDemoAccount}>
          Fill in these details
        </Button>
      </div>
    </AuthShell>
  )
}
