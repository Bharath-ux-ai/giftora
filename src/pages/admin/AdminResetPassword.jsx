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

function ResetForm() {
  const { configured, loading, user, updatePassword } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const { field, formRef, handleSubmit } = useForm(
    { password: '', confirmPassword: '' },
    { password: 'password', confirmPassword: 'requiredPassword' },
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
      await updatePassword(values.password)
      notify('Admin password updated')
      navigate('/admin', { replace: true })
    } catch (e) {
      setError(e.message || 'Could not update password')
    } finally {
      setBusy(false)
    }
  })

  const confirmProps = field('confirmPassword')

  return (
    <div className="mt-6">
      {loading && <p className="text-muted">Checking your reset link...</p>}
      {!loading && configured && !user && (
        <Notice title="Reset link needed">
          Open the password reset link from your email, or <Link to="/admin/forgot-password" className="link text-charcoal">request a new one</Link>.
        </Notice>
      )}
      {!configured && (
        <Notice title="Demo mode active">
          Reset your browser demo admin credentials on the <Link to="/admin/forgot-password" className="link text-charcoal">demo reset page</Link>.
        </Notice>
      )}
      {error && <Notice role="alert" title="Could not update password" className="mb-5">{error}</Notice>}
      {configured && user && (
        <form ref={formRef} noValidate onSubmit={submit} className="space-y-5">
          <Field label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" {...field('password')} />
          <Field
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            {...confirmProps}
            onChange={(e) => { setConfirmError(''); confirmProps.onChange(e) }}
            error={confirmError || confirmProps.error}
          />
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Saving...' : 'Save new password'}</Button>
        </form>
      )}
    </div>
  )
}

export default function AdminResetPassword() {
  useSeo({ title: 'Set new admin password, shop admin', noindex: true })
  return (
    <ToastProvider>
      <div className="flex min-h-dvh flex-col justify-center bg-ivory px-5 py-12 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 text-center">
            <Link to="/" className="font-display text-3xl tracking-[0.14em]">{brand.name}</Link>
            <p className="mt-1 text-sm text-muted">Shop admin</p>
          </div>
          <div className="panel p-6 sm:p-8">
            <h1 className="text-heading">Set new admin password</h1>
            <ResetForm />
          </div>
          <p className="mt-6 text-center text-[0.9375rem]">
            <Link to="/admin/login" className="link text-charcoal">Back to admin sign in</Link>
          </p>
        </div>
      </div>
    </ToastProvider>
  )
}
