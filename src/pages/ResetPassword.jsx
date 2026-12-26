import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthPanel from '../components/layout/AuthPanel.jsx'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'

export default function ResetPassword() {
  useSeo({ title: 'Set new password', noindex: true })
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
      notify('Password updated')
      navigate('/account', { replace: true })
    } catch (e) {
      setError(e.message || 'Could not update password')
    } finally {
      setBusy(false)
    }
  })

  const confirmProps = field('confirmPassword')

  return (
    <AuthPanel
      title="Set a new password"
      formRef={formRef}
      onSubmit={submit}
      footer={<Link to="/login" className="link text-charcoal">Back to sign in</Link>}
    >
      {loading && <p className="text-muted">Checking your reset link...</p>}
      {!loading && configured && !user && (
        <Notice title="Reset link needed">
          Open the password reset link from your email, or <Link to="/forgot-password" className="link text-charcoal">request a new one</Link>.
        </Notice>
      )}
      {error && <Notice role="alert" title="Could not update password">{error}</Notice>}
      {(!configured || user) && (
        <>
          <Field label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" {...field('password')} />
          <Field
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            {...confirmProps}
            onChange={(e) => { setConfirmError(''); confirmProps.onChange(e) }}
            error={confirmError || confirmProps.error}
          />
          <Button type="submit" disabled={busy || !user} className="w-full">{busy ? 'Saving...' : 'Update password'}</Button>
        </>
      )}
    </AuthPanel>
  )
}
