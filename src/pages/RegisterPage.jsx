import { Link, Navigate, useSearchParams } from 'react-router'
import AuthShell from '../components/auth/AuthShell'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import TextField from '../components/ui/TextField'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { authPath, safeNextPath } from '../lib/authRedirect'
import { PASSWORD_HINT, validateRegistration } from '../lib/validation'

export default function RegisterPage() {
  usePageMeta({ title: 'Create an account' })
  const { user, register } = useAuth()
  const { notify } = useToast()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))

  const form = useForm({
    initialValues: { name: '', email: '', password: '' },
    validate: validateRegistration,
    async onSubmit(values) {
      const created = await register(values)
      notify({ message: `Welcome, ${created.name}. Your account is ready.` })
    },
  })

  if (user) return <Navigate to={next} replace />

  return (
    <AuthShell
      title="Create an account"
      intro="An account lets you check out and keeps your orders together."
      footer={
        <>
          Already have an account?{' '}
          <Link to={authPath('/signin', next)} className="font-bold text-primary underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-5">
        {form.formError && <Alert>{form.formError}</Alert>}
        <TextField
          label="Name"
          name="name"
          autoComplete="name"
          value={form.values.name}
          error={form.errors.name}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
        />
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
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          value={form.values.password}
          error={form.errors.password}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
        />
        <Button type="submit" size="lg" fullWidth disabled={form.submitting}>
          {form.submitting ? 'Creating your account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  )
}
