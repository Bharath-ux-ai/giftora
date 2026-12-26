import { useState } from 'react'
import { Link } from 'react-router'
import AddressBook from '../components/account/AddressBook.jsx'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'

function ProfileForm({ initial, email, onSave }) {
  const notify = useToast()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { field, formRef, handleSubmit } = useForm(initial, { fullName: 'name', phone: 'optionalMobile' })

  const submit = handleSubmit(async (values) => {
    setSaving(true)
    setError('')
    try {
      await onSave(values)
      notify('Profile updated')
    } catch (e) {
      setError(e.message || 'Could not update profile')
    } finally {
      setSaving(false)
    }
  })

  return (
    <section aria-labelledby="profile-title" className="max-w-xl">
      <h2 id="profile-title" className="text-heading">Your details</h2>
      <form ref={formRef} noValidate onSubmit={submit} className="mt-5 space-y-5">
        {error && <Notice role="alert" title="Could not save profile">{error}</Notice>}
        <Field label="Full name" autoComplete="name" {...field('fullName')} />
        <Field label="Mobile number" optional type="tel" inputMode="tel" autoComplete="tel-national" {...field('phone')} />
        <Field label="Email" type="email" value={email} disabled readOnly className="opacity-75" />
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
      </form>
    </section>
  )
}

export default function Account() {
  useSeo({ title: 'My account', noindex: true })
  const { configured, loading, user, profile, role, signOut, updateProfile } = useAuth()
  const notify = useToast()
  const [signingOut, setSigningOut] = useState(false)

  if (!configured) {
    return (
      <StateMessage as="h1" title="My account" action={<Button to="/login">Sign in</Button>}>
        Accounts activate once Supabase credentials (<code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>) are added to <code>.env.local</code>.
      </StateMessage>
    )
  }

  if (loading) {
    return <div role="status" className="page animate-pulse py-20"><span className="sr-only">Loading account</span><div className="h-64 bg-line" /></div>
  }

  if (!user) {
    return (
      <StateMessage
        as="h1"
        title="My account"
        action={
          <div className="flex flex-wrap justify-center gap-4">
            <Button to="/login">Sign in</Button>
            <Button to="/register" variant="outline">Create account</Button>
          </div>
        }
      >
        Sign in to edit your profile, save delivery addresses and view your orders.
      </StateMessage>
    )
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
      notify('Signed out')
    } catch (e) {
      notify(e.message || 'Could not sign out')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
      <PageHeader title="My account">
        {profile?.fullName ? `Welcome back, ${profile.fullName}.` : user.email}
        {role === 'admin' && <span className="ml-3 border border-champagne px-2 py-0.5 text-xs text-champagne-deep">Admin</span>}
      </PageHeader>
      <div className="page space-y-12 pt-10 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <nav aria-label="Account sections" className="flex flex-wrap gap-x-7 gap-y-2 text-[0.9375rem]">
            {role === 'admin' && <Link to="/admin" className="link">Shop admin</Link>}
            <Link to="/account/orders" className="link">My orders</Link>
            <Link to="/wishlist" className="link">Wishlist</Link>
            <Link to="/reset-password" className="link">Change password</Link>
          </nav>
          <Button variant="outline" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? 'Signing out...' : 'Sign out'}
          </Button>
        </div>

        <ProfileForm
          key={`${profile?.fullName ?? ''}-${profile?.phone ?? ''}`}
          initial={{ fullName: profile?.fullName ?? '', phone: profile?.phone ?? '' }}
          email={user.email ?? ''}
          onSave={updateProfile}
        />

        <AddressBook userId={user.id} defaultName={profile?.fullName ?? ''} defaultPhone={profile?.phone ?? ''} />
      </div>
    </>
  )
}
