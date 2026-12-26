import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import Notice from '../ui/Notice.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useForm } from '../../hooks/useForm.js'
import {
  clearDemoAdminCredentials,
  DEMO_ADMIN_EVENT,
  getDemoAdmin,
  lockDemoAdminSession,
  setDemoAdminCredentials,
  updateDemoAdminEmail,
  updateDemoAdminPassword,
} from '../../lib/demoAdminAuth.js'
import { listAdminTeam, setTeamRoleByEmail } from '../../services/adminAuth.js'

function PasswordUpdateForm({ onSave, submitLabel = 'Update password' }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const { field, formRef, handleSubmit, setValue } = useForm(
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
      await onSave(values.password)
      setValue('password', '')
      setValue('confirmPassword', '')
    } catch (e) {
      setError(e.message || 'Could not update password')
    } finally {
      setBusy(false)
    }
  })

  const confirmProps = field('confirmPassword')

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="space-y-4">
      {error && <Notice role="alert" title="Password not updated">{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" {...field('password')} />
        <Field
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          {...confirmProps}
          onChange={(e) => { setConfirmError(''); confirmProps.onChange(e) }}
          error={confirmError || confirmProps.error}
        />
      </div>
      <Button type="submit" disabled={busy}>{busy ? 'Saving...' : submitLabel}</Button>
    </form>
  )
}

function TeamAccessPanel({ currentUserId }) {
  const notify = useToast()
  const [team, setTeam] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [role, setRole] = useState('admin')
  const { field, formRef, handleSubmit, setValue } = useForm({ email: '' }, { email: 'email' })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setTeam(await listAdminTeam())
    } catch (e) {
      setError(e.message || 'Could not load admin team')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const addMember = handleSubmit(async ({ email }) => {
    setBusy(true)
    setError('')
    try {
      await setTeamRoleByEmail(email, role)
      setValue('email', '')
      notify(`Granted ${role} access`)
      await load()
    } catch (e) {
      setError(e.message || 'Could not update role')
    } finally {
      setBusy(false)
    }
  })

  const revoke = async (email) => {
    setBusy(true)
    setError('')
    try {
      await setTeamRoleByEmail(email, null)
      notify(`Removed ${email} from admin team`)
      await load()
    } catch (e) {
      setError(e.message || 'Could not remove access')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="border-t border-line pt-6">
      <h3 className="subhead">Admin team access</h3>
      <p className="mt-1 mb-4 text-sm text-muted">Grant or remove shop admin access for registered accounts.</p>
      {error && <Notice role="alert" title="Team access error" className="mb-4">{error}</Notice>}
      {loading ? (
        <div className="h-16 animate-pulse rounded-lg bg-line/60" />
      ) : (
        <ul className="mb-5 divide-y divide-line rounded-xl border border-line bg-ivory/60">
          {team.map((member) => (
            <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[0.9375rem]">
              <div>
                <p className="font-medium">{member.email || member.userId}</p>
                {member.fullName && <p className="text-xs text-muted">{member.fullName}</p>}
              </div>
              <div className="flex items-center gap-4">
                <span className="pill px-2.5 py-0.5 text-xs font-medium capitalize">{member.role}</span>
                {member.userId !== currentUserId && (
                  <button type="button" disabled={busy} onClick={() => revoke(member.email)} className="text-sm text-danger underline underline-offset-4">
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <form ref={formRef} noValidate onSubmit={addMember} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Field label="Registered user email" type="email" className="flex-1" {...field('email')} />
        <div>
          <label htmlFor="admin-role-select" className="mb-1.5 block text-[0.9375rem] font-medium">Role</label>
          <select id="admin-role-select" value={role} onChange={(e) => setRole(e.target.value)} className="field min-h-[3.125rem] sm:w-32">
            <option value="admin">Admin</option>
            <option value="staff">Staff</option>
          </select>
        </div>
        <Button type="submit" variant="outline" disabled={busy} className="sm:mt-[1.9rem]">{busy ? 'Adding...' : 'Grant access'}</Button>
      </form>
    </div>
  )
}

function SupabaseCredentials() {
  const { user, updateEmail, updatePassword, requestPasswordReset } = useAuth()
  const notify = useToast()
  const [emailBusy, setEmailBusy] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [emailNote, setEmailNote] = useState('')
  const [resetNote, setResetNote] = useState('')
  const emailForm = useForm({ email: user?.email ?? '' }, { email: 'email' })

  const saveEmail = emailForm.handleSubmit(async ({ email }) => {
    setEmailBusy(true)
    setEmailError('')
    setEmailNote('')
    try {
      await updateEmail(email)
      setEmailNote(`Confirmation link sent to ${email.trim()}. Open it to finish changing your login email.`)
      notify('Confirmation email sent')
    } catch (e) {
      setEmailError(e.message || 'Could not update email')
    } finally {
      setEmailBusy(false)
    }
  })

  const sendReset = async () => {
    if (!user?.email) return
    setResetBusy(true)
    setResetNote('')
    try {
      await requestPasswordReset(user.email, '/admin/reset-password')
      setResetNote(`Password reset email sent to ${user.email}.`)
      notify('Reset email sent')
    } catch (e) {
      setEmailError(e.message || 'Could not send reset email')
    } finally {
      setResetBusy(false)
    }
  }

  return (
    <section className="panel max-w-2xl space-y-8 p-5 sm:p-7" aria-labelledby="admin-creds-title">
      <div>
        <h2 id="admin-creds-title" className="text-heading">Admin email &amp; password</h2>
        <p className="mt-1 text-muted">Update your login email, set a new password, or send a password reset link.</p>
      </div>

      <form ref={emailForm.formRef} noValidate onSubmit={saveEmail} className="space-y-4">
        <h3 className="subhead">Login email</h3>
        {emailError && <Notice role="alert" title="Could not update email">{emailError}</Notice>}
        {emailNote && <Notice role="status" title="Confirm email change">{emailNote}</Notice>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <Field label="Admin email" type="email" autoComplete="email" className="flex-1" {...emailForm.field('email')} />
          <Button type="submit" variant="outline" disabled={emailBusy} className="sm:mt-[1.9rem]">
            {emailBusy ? 'Sending...' : 'Update email'}
          </Button>
        </div>
      </form>

      <div className="border-t border-line pt-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h3 className="subhead">Password &amp; reset</h3>
            <p className="text-sm text-muted">Set a new password right here or email yourself a reset link.</p>
          </div>
          <Button variant="outline" onClick={sendReset} disabled={resetBusy}>
            {resetBusy ? 'Sending...' : 'Send reset email'}
          </Button>
        </div>
        {resetNote && <Notice role="status" title="Reset link sent" className="mb-4">{resetNote}</Notice>}
        <PasswordUpdateForm
          onSave={async (pw) => {
            await updatePassword(pw)
            notify('Admin password updated')
          }}
        />
      </div>

      <TeamAccessPanel currentUserId={user?.id} />
    </section>
  )
}

function DemoCredentials() {
  const navigate = useNavigate()
  const notify = useToast()
  const [demo, setDemo] = useState(getDemoAdmin)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmError, setConfirmError] = useState('')

  useEffect(() => {
    const sync = () => setDemo(getDemoAdmin())
    window.addEventListener(DEMO_ADMIN_EVENT, sync)
    return () => window.removeEventListener(DEMO_ADMIN_EVENT, sync)
  }, [])

  const initialForm = useForm(
    { email: '', password: '', confirmPassword: '' },
    { email: 'email', password: 'password', confirmPassword: 'requiredPassword' },
  )
  const emailForm = useForm({ email: demo?.email ?? '' }, { email: 'email' })

  const createDemoLogin = initialForm.handleSubmit(async (values) => {
    setError('')
    setConfirmError('')
    if (values.password !== values.confirmPassword) {
      setConfirmError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await setDemoAdminCredentials({ email: values.email, password: values.password })
      setDemo(getDemoAdmin())
      notify('Admin email & password saved for this browser')
    } catch (e) {
      setError(e.message || 'Could not save credentials')
    } finally {
      setBusy(false)
    }
  })

  const saveEmail = emailForm.handleSubmit(async ({ email }) => {
    setBusy(true)
    setError('')
    try {
      await updateDemoAdminEmail(email)
      setDemo(getDemoAdmin())
      notify('Admin email updated')
    } catch (e) {
      setError(e.message || 'Could not update email')
    } finally {
      setBusy(false)
    }
  })

  const lockNow = () => {
    lockDemoAdminSession()
    navigate('/admin/login')
  }

  const removeLock = () => {
    clearDemoAdminCredentials()
    setDemo(null)
    notify('Admin login reset — set new credentials to continue')
    navigate('/admin/login')
  }

  const confirmField = initialForm.field('confirmPassword')

  return (
    <section className="panel max-w-2xl space-y-6 p-5 sm:p-7" aria-labelledby="admin-creds-title">
      <div>
        <h2 id="admin-creds-title" className="text-heading">Admin email &amp; password</h2>
        <p className="mt-1 text-muted">Set, update, or reset the admin portal login.</p>
      </div>

      <Notice title="Demo browser credentials">
        Supabase is not configured yet, so these credentials are hashed and saved in this browser only. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> for live server-verified admin access.
      </Notice>

      {error && <Notice role="alert" title="Action failed">{error}</Notice>}

      {!demo ? (
        <form ref={initialForm.formRef} noValidate onSubmit={createDemoLogin} className="space-y-5">
          <Field label="Admin email" type="email" autoComplete="email" {...initialForm.field('email')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" type="password" autoComplete="new-password" hint="At least 10 characters" {...initialForm.field('password')} />
            <Field
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              {...confirmField}
              onChange={(e) => { setConfirmError(''); confirmField.onChange(e) }}
              error={confirmError || confirmField.error}
            />
          </div>
          <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Set admin email & password'}</Button>
        </form>
      ) : (
        <div className="space-y-8">
          <form ref={emailForm.formRef} noValidate onSubmit={saveEmail} className="space-y-4">
            <h3 className="subhead">Login email</h3>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <Field label="Admin email" type="email" autoComplete="email" className="flex-1" {...emailForm.field('email')} />
              <Button type="submit" variant="outline" disabled={busy} className="sm:mt-[1.9rem]">Update email</Button>
            </div>
          </form>

          <div className="border-t border-line pt-6">
            <h3 className="subhead mb-1">Reset / change password</h3>
            <p className="mb-4 text-sm text-muted">Choose a new password for {demo.email}.</p>
            <PasswordUpdateForm
              submitLabel="Reset password"
              onSave={async (pw) => {
                await updateDemoAdminPassword(pw)
                setDemo(getDemoAdmin())
                notify('Admin password updated')
              }}
            />
          </div>

          <div className="flex flex-wrap gap-3 border-t border-line pt-6">
            <Button variant="outline" onClick={lockNow}>Lock &amp; test sign-in</Button>
            <Button variant="outline" onClick={removeLock}>Reset login &amp; set new</Button>
          </div>
        </div>
      )}
    </section>
  )
}

export default function AdminCredentialsCard() {
  const { configured } = useAuth()
  return configured ? <SupabaseCredentials /> : <DemoCredentials />
}
