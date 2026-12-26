import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Notice from '../../components/ui/Notice.jsx'
import { brand } from '../../config/brand.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { ToastProvider, useToast } from '../../context/ToastContext.jsx'
import { useForm } from '../../hooks/useForm.js'
import { useSeo } from '../../hooks/useSeo.js'
import { clearDemoAdminCredentials, getDemoAdmin, setDemoAdminCredentials } from '../../lib/demoAdminAuth.js'

function SupabaseResetRequest() {
  const { requestPasswordReset } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const { field, formRef, handleSubmit } = useForm({ email: '' }, { email: 'email' })

  const submit = handleSubmit(async ({ email }) => {
    setBusy(true)
    setError('')
    try {
      await requestPasswordReset(email, '/admin/reset-password')
      setSentTo(email.trim())
    } catch (e) {
      setError(e.message || 'Could not send reset link')
    } finally {
      setBusy(false)
    }
  })

  return (
    <>
      {error && <Notice role="alert" title="Could not send link" className="mb-5">{error}</Notice>}
      {sentTo ? (
        <Notice role="status" title="Check your inbox">
          If an account exists for <strong>{sentTo}</strong>, a password reset link is on its way.
        </Notice>
      ) : (
        <form ref={formRef} noValidate onSubmit={submit} className="space-y-5">
          <Field label="Admin email" type="email" autoComplete="email" {...field('email')} />
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Sending link...' : 'Send reset link'}</Button>
        </form>
      )}
    </>
  )
}

function DemoResetPanel() {
  const navigate = useNavigate()
  const notify = useToast()
  const demo = getDemoAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const { field, formRef, handleSubmit } = useForm(
    { email: demo?.email ?? '', password: '', confirmPassword: '' },
    { email: 'email', password: 'password', confirmPassword: 'requiredPassword' },
  )

  const submit = handleSubmit(async (values) => {
    setError('')
    setConfirmError('')
    if (values.password !== values.confirmPassword) {
      setConfirmError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await setDemoAdminCredentials({ email: values.email, password: values.password })
      notify('Demo admin login updated')
      navigate('/admin/settings', { replace: true })
    } catch (e) {
      setError(e.message || 'Could not reset demo credentials')
    } finally {
      setBusy(false)
    }
  })

  const removeLock = () => {
    clearDemoAdminCredentials()
    notify('Saved admin credentials cleared')
    navigate('/admin/login', { replace: true })
  }

  const confirmProps = field('confirmPassword')

  return (
    <div className="space-y-6">
      <Notice title="Demo browser reset">
        Supabase is not connected yet, so no email is sent. Set a new demo admin email and password below, or remove the demo lock.
      </Notice>
      {error && <Notice role="alert" title="Could not reset" className="mb-5">{error}</Notice>}
      <form ref={formRef} noValidate onSubmit={submit} className="space-y-5">
        <Field label="Admin email" type="email" autoComplete="email" {...field('email')} />
        <Field label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" {...field('password')} />
        <Field
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          {...confirmProps}
          onChange={(e) => { setConfirmError(''); confirmProps.onChange(e) }}
          error={confirmError || confirmProps.error}
        />
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Saving...' : 'Save new email & password'}</Button>
      </form>
      {demo && (
        <Button variant="outline" onClick={removeLock} className="w-full">Clear saved login &amp; start fresh</Button>
      )}
    </div>
  )
}

export default function AdminForgotPassword() {
  useSeo({ title: 'Reset admin password, shop admin', noindex: true })
  const { configured } = useAuth()
  return (
    <ToastProvider>
      <div className="flex min-h-dvh flex-col justify-center bg-ivory px-5 py-12 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 text-center">
            <Link to="/" className="font-display text-3xl tracking-[0.14em]">{brand.name}</Link>
            <p className="mt-1 text-sm text-muted">Shop admin</p>
          </div>
          <div className="panel p-6 sm:p-8">
            <h1 className="text-heading">Reset admin password</h1>
            <p className="mt-1.5 mb-6 text-[0.9375rem] text-muted">
              {configured ? 'Enter your admin email to receive a password reset link.' : 'Reset or remove your browser demo admin credentials.'}
            </p>
            {configured ? <SupabaseResetRequest /> : <DemoResetPanel />}
          </div>
          <p className="mt-6 text-center text-[0.9375rem]">
            <Link to="/admin/login" className="link text-charcoal">Back to admin sign in</Link>
          </p>
        </div>
      </div>
    </ToastProvider>
  )
}
