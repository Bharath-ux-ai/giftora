import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import AuthPanel from '../components/layout/AuthPanel.jsx'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'

const safeRedirect = (value) => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/account')

export default function Login() {
  useSeo({ title: 'Sign in', noindex: true })
  const { user, signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const { field, formRef, handleSubmit } = useForm({ email: '', password: '' }, { email: 'email', password: 'requiredPassword' })

  const destination = safeRedirect(location.state?.from)
  if (user) return <Navigate to={destination} replace />

  const submit = handleSubmit(async (values) => {
    setBusy(true)
    setAuthError('')
    try {
      await signIn(values)
      navigate(destination, { replace: true })
    } catch (e) {
      setAuthError(e.message || 'Could not sign in')
    } finally {
      setBusy(false)
    }
  })

  return (
    <AuthPanel
      title="Sign in"
      formRef={formRef}
      onSubmit={submit}
      footer={
        <span className="flex flex-wrap items-center justify-between gap-4">
          <span>New here? <Link to="/register" state={{ from: destination }} className="link text-charcoal">Create an account</Link></span>
          <Link to="/forgot-password" className="link text-charcoal">Forgot password?</Link>
        </span>
      }
    >
      {authError && <Notice role="alert" title="Could not sign in">{authError}</Notice>}
      <Field label="Email" type="email" autoComplete="email" {...field('email')} />
      <Field label="Password" type="password" autoComplete="current-password" {...field('password')} />
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Signing in...' : 'Sign in'}</Button>
    </AuthPanel>
  )
}
