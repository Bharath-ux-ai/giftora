import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Notice from '../../components/ui/Notice.jsx'
import { brand } from '../../config/brand.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { ToastProvider, useToast } from '../../context/ToastContext.jsx'
import { useForm } from '../../hooks/useForm.js'
import { useSeo } from '../../hooks/useSeo.js'
import { getDemoAdmin, isDemoAdminUnlocked, setDemoAdminCredentials, verifyDemoAdminLogin } from '../../lib/demoAdminAuth.js'
import { claimInitialAdmin, hasAnyAdmin } from '../../services/adminAuth.js'

const safeAdminRedirect = (value) => (typeof value === 'string' && value.startsWith('/admin') ? value : '/admin')

function AdminAuthShell({ title, subtitle, children, footer }) {
  useSeo({ title: `${title}, shop admin`, noindex: true })
  return (
    <div className="flex min-h-dvh flex-col justify-center bg-ivory px-5 py-12 sm:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="font-display text-3xl tracking-[0.14em]">{brand.name}</Link>
          <p className="mt-1 text-sm text-muted">Shop admin</p>
        </div>
        <div className="panel p-6 sm:p-8">
          <h1 className="text-heading">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[0.9375rem] text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-[0.9375rem] text-muted">{footer}</div>}
      </div>
    </div>
  )
}

function SupabaseAdminGate({ destination }) {
  const { loading, accountReady, user, role, signIn, signUp, signOut, refreshProfile } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const [adminExists, setAdminExists] = useState(null)
  const [mode, setMode] = useState('signin')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')

  const loginForm = useForm({ email: '', password: '' }, { email: 'email', password: 'requiredPassword' })
  const setupForm = useForm(
    { name: '', email: '', password: '', confirmPassword: '' },
    { name: 'name', email: 'email', password: 'password', confirmPassword: 'requiredPassword' },
  )

  useEffect(() => {
    let cancelled = false
    hasAnyAdmin()
      .then((exists) => {
        if (cancelled) return
        setAdminExists(exists)
        if (!exists) setMode('setup')
      })
      .catch(() => {
        if (!cancelled) setAdminExists(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (loading || !accountReady || adminExists === null) {
    return <div role="status" className="p-10"><span className="sr-only">Checking admin access</span></div>
  }

  if (user && role === 'admin') return <Navigate to={destination} replace />

  const handleClaim = async () => {
    setBusy(true)
    setError('')
    try {
      await claimInitialAdmin()
      await refreshProfile()
      notify('Admin access enabled')
      navigate(destination, { replace: true })
    } catch (e) {
      setError(e.message || 'Could not enable admin access')
    } finally {
      setBusy(false)
    }
  }

  if (user && role !== 'admin') {
    return (
      <AdminAuthShell
        title="Admin access"
        subtitle={adminExists ? 'This signed-in account is not on the shop admin team.' : 'No admin has been set up yet.'}
        footer={<Link to="/" className="link text-charcoal">Go to the shop</Link>}
      >
        {error && <Notice role="alert" title="Action failed" className="mb-5">{error}</Notice>}
        <p className="mb-5 text-[0.9375rem] text-muted">
          Signed in as <strong className="font-medium text-charcoal">{user.email}</strong>.
        </p>
        <div className="space-y-3">
          {!adminExists && (
            <Button onClick={handleClaim} disabled={busy} className="w-full">
              {busy ? 'Enabling admin...' : 'Set this account as admin'}
            </Button>
          )}
          <Button variant="outline" onClick={() => signOut()} disabled={busy} className="w-full">
            Sign out &amp; switch account
          </Button>
        </div>
      </AdminAuthShell>
    )
  }

  const submitSignIn = loginForm.handleSubmit(async (values) => {
    setBusy(true)
    setError('')
    try {
      await signIn(values)
      if (!adminExists) {
        try {
          await claimInitialAdmin()
        } catch {
          /* Another admin may have claimed first; refreshProfile will resolve role. */
        }
      }
      await refreshProfile()
      navigate(destination, { replace: true })
    } catch (e) {
      setError(e.message || 'Could not sign in')
    } finally {
      setBusy(false)
    }
  })

  const submitSetup = setupForm.handleSubmit(async (values) => {
    setError('')
    setConfirmError('')
    if (values.password !== values.confirmPassword) {
      setConfirmError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      const data = await signUp({ fullName: values.name, email: values.email, password: values.password })
      if (data.session) {
        await claimInitialAdmin()
        await refreshProfile()
        notify('Admin account created')
        navigate(destination, { replace: true })
      } else {
        setPendingEmail(values.email.trim())
      }
    } catch (e) {
      setError(e.message || 'Could not create admin account')
    } finally {
      setBusy(false)
    }
  })

  const confirmField = setupForm.field('confirmPassword')

  if (mode === 'setup' && !adminExists) {
    return (
      <AdminAuthShell
        title="Set up admin account"
        subtitle="Choose the email and password for your shop admin portal."
        footer={
          <button type="button" onClick={() => { setError(''); setMode('signin') }} className="link text-charcoal">
            Already have an account? Sign in
          </button>
        }
      >
        {error && <Notice role="alert" title="Setup failed" className="mb-5">{error}</Notice>}
        {pendingEmail ? (
          <Notice role="status" title="Confirm your admin email">
            We sent a confirmation link to <strong>{pendingEmail}</strong>. Confirm it, then sign in here to finish claiming admin access.
          </Notice>
        ) : (
          <form ref={setupForm.formRef} noValidate onSubmit={submitSetup} className="space-y-5">
            <Field label="Your name" autoComplete="name" {...setupForm.field('name')} />
            <Field label="Admin email" type="email" autoComplete="email" {...setupForm.field('email')} />
            <Field label="Password" type="password" autoComplete="new-password" hint="At least 10 characters" {...setupForm.field('password')} />
            <Field
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              {...confirmField}
              onChange={(e) => { setConfirmError(''); confirmField.onChange(e) }}
              error={confirmError || confirmField.error}
            />
            <Button type="submit" disabled={busy} className="w-full">{busy ? 'Setting up...' : 'Create admin login'}</Button>
          </form>
        )}
      </AdminAuthShell>
    )
  }

  return (
    <AdminAuthShell
      title="Admin sign in"
      subtitle="Enter your shop admin email and password."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!adminExists ? (
            <button type="button" onClick={() => { setError(''); setMode('setup') }} className="link text-charcoal">
              First-time admin setup
            </button>
          ) : (
            <Link to="/" className="link text-charcoal">Back to shop</Link>
          )}
          <Link to="/admin/forgot-password" className="link text-charcoal">Forgot password?</Link>
        </div>
      }
    >
      {error && (
        <Notice role="alert" title="Could not sign in" className="mb-5">
          {error}
          {/invalid login credentials/i.test(error) && (
            <span className="mt-1.5 block text-sm">
              Check your Supabase admin email and password, or use <strong>Forgot password?</strong> below to set a new password.
            </span>
          )}
        </Notice>
      )}
      <form ref={loginForm.formRef} noValidate onSubmit={submitSignIn} className="space-y-5">
        <Field label="Admin email" type="email" autoComplete="email" {...loginForm.field('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...loginForm.field('password')} />
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Signing in...' : 'Sign in to admin'}</Button>
      </form>
    </AdminAuthShell>
  )
}

function DemoAdminLogin({ destination }) {
  const navigate = useNavigate()
  const notify = useToast()
  const existing = getDemoAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')

  const loginForm = useForm({ email: existing?.email ?? '', password: '' }, { email: 'email', password: 'requiredPassword' })
  const setupForm = useForm(
    { email: '', password: '', confirmPassword: '' },
    { email: 'email', password: 'password', confirmPassword: 'requiredPassword' },
  )

  if (isDemoAdminUnlocked()) return <Navigate to={destination} replace />

  const submitLogin = loginForm.handleSubmit(async (values) => {
    setBusy(true)
    setError('')
    try {
      await verifyDemoAdminLogin(values)
      notify('Signed in to demo admin')
      navigate(destination, { replace: true })
    } catch (e) {
      setError(e.message || 'Could not sign in')
    } finally {
      setBusy(false)
    }
  })

  const submitSetup = setupForm.handleSubmit(async (values) => {
    setError('')
    setConfirmError('')
    if (values.password !== values.confirmPassword) {
      setConfirmError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await setDemoAdminCredentials({ email: values.email, password: values.password })
      notify('Admin login created for this browser')
      navigate(destination, { replace: true })
    } catch (e) {
      setError(e.message || 'Could not save credentials')
    } finally {
      setBusy(false)
    }
  })

  if (!existing) {
    const confirmField = setupForm.field('confirmPassword')
    return (
      <AdminAuthShell
        title="Set admin login"
        subtitle="Create an email and password before opening the shop admin."
        footer={<Link to="/" className="link text-charcoal">Back to shop</Link>}
      >
        <Notice title="Demo browser login" className="mb-5">
          Supabase is not configured yet. These credentials will protect the admin portal in this browser and can be changed or reset in Settings.
        </Notice>
        {error && <Notice role="alert" title="Setup failed" className="mb-5">{error}</Notice>}
        <form ref={setupForm.formRef} noValidate onSubmit={submitSetup} className="space-y-5">
          <Field label="Admin email (username)" type="email" autoComplete="email" {...setupForm.field('email')} />
          <Field label="Password" type="password" autoComplete="new-password" hint="At least 10 characters" {...setupForm.field('password')} />
          <Field
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            {...confirmField}
            onChange={(e) => { setConfirmError(''); confirmField.onChange(e) }}
            error={confirmError || confirmField.error}
          />
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Saving...' : 'Save & enter admin'}</Button>
        </form>
      </AdminAuthShell>
    )
  }

  return (
    <AdminAuthShell
      title="Admin sign in"
      subtitle="Enter your admin email and password."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="link text-charcoal">Back to shop</Link>
          <Link to="/admin/forgot-password" className="link text-charcoal">Reset password?</Link>
        </div>
      }
    >
      <Notice title="Demo browser login" className="mb-5">
        Supabase is not connected yet. Sign in with the credentials saved in this browser.
      </Notice>
      {error && <Notice role="alert" title="Could not sign in" className="mb-5">{error}</Notice>}
      <form ref={loginForm.formRef} noValidate onSubmit={submitLogin} className="space-y-5">
        <Field label="Admin email (username)" type="email" autoComplete="email" {...loginForm.field('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...loginForm.field('password')} />
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Signing in...' : 'Sign in'}</Button>
      </form>
    </AdminAuthShell>
  )
}

export default function AdminLogin() {
  const { configured } = useAuth()
  const location = useLocation()
  const destination = safeAdminRedirect(location.state?.from)
  return (
    <ToastProvider>
      {configured ? <SupabaseAdminGate destination={destination} /> : <DemoAdminLogin destination={destination} />}
    </ToastProvider>
  )
}
