import { useState } from 'react'
import { Link } from 'react-router'
import AuthPanel from '../components/layout/AuthPanel.jsx'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'

export default function ForgotPassword() {
  useSeo({ title: 'Reset password', noindex: true })
  const { requestPasswordReset } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const { field, formRef, handleSubmit } = useForm({ email: '' }, { email: 'email' })

  const submit = handleSubmit(async ({ email }) => {
    setBusy(true)
    setError('')
    try {
      await requestPasswordReset(email)
      setSentTo(email.trim())
    } catch (e) {
      setError(e.message || 'Could not send reset email')
    } finally {
      setBusy(false)
    }
  })

  return (
    <AuthPanel
      title="Forgot password"
      intro="Enter your email address and we will send a link to choose a new password."
      formRef={formRef}
      onSubmit={submit}
      footer={<Link to="/login" className="link text-charcoal">Back to sign in</Link>}
    >
      {error && <Notice role="alert" title="Could not send link">{error}</Notice>}
      {sentTo ? (
        <Notice role="status" title="Check your inbox">
          If an account exists for <strong>{sentTo}</strong>, a password reset link is on its way.
        </Notice>
      ) : (
        <>
          <Field label="Email" type="email" autoComplete="email" {...field('email')} />
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Sending link...' : 'Send reset link'}</Button>
        </>
      )}
    </AuthPanel>
  )
}
