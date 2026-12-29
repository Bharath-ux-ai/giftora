import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import AuthPanel from '../components/layout/AuthPanel.jsx'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'

const initial = { name: '', email: '', phone: '', password: '', confirmPassword: '' }
const schema = { name: 'name', email: 'email', phone: 'optionalMobile', password: 'password', confirmPassword: 'requiredPassword' }
const safeRedirect = (value) => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/account')

export default function Register() {
  useSeo({ title: 'Create an account', noindex: true })
  const { user, signUp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')
  const { field, formRef, handleSubmit } = useForm(initial, schema)

  const destination = safeRedirect(location.state?.from)
  if (user) return <Navigate to={destination} replace />

  const submit = handleSubmit(async (values) => {
    setError('')
    setConfirmError('')
    if (values.password !== values.confirmPassword) {
      setConfirmError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      const data = await signUp({ fullName: values.name, email: values.email, phone: values.phone, password: values.password })
      if (data.session) navigate(destination, { replace: true })
      else setPendingEmail(values.email.trim())
    } catch (e) {
      setError(e.message || 'Could not create account')
    } finally {
      setBusy(false)
    }
  })

  const confirmProps = field('confirmPassword')

  return (
    <AuthPanel
      title="Create an account"
      formRef={formRef}
      onSubmit={submit}
      footer={<>Already have one? <Link to="/login" state={{ from: destination }} className="link text-charcoal">Sign in</Link></>}
    >
      {error && <Notice role="alert" title="Could not create account">{error}</Notice>}
      {pendingEmail ? (
        <Notice role="status" title="Check your email">
          We sent a confirmation link to <strong>{pendingEmail}</strong>. Open it to verify your account, then sign in.
        </Notice>
      ) : (
        <>
          <Field label="Full name" autoComplete="name" {...field('name')} />
          <Field label="Email" type="email" autoComplete="email" {...field('email')} />
          <Field label="Mobile number" optional type="tel" inputMode="tel" autoComplete="tel-national" {...field('phone')} />
          <Field label="Password" type="password" autoComplete="new-password" hint="At least 10 characters" {...field('password')} />
          <Field
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            {...confirmProps}
            onChange={(e) => { setConfirmError(''); confirmProps.onChange(e) }}
            error={confirmError || confirmProps.error}
          />
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Creating account...' : 'Create account'}</Button>
        </>
      )}
    </AuthPanel>
  )
}
