import { useState } from 'react'
import AdminCredentialsCard from '../../components/admin/AdminCredentialsCard.jsx'
import DeliverySettingsCard from '../../components/admin/DeliverySettingsCard.jsx'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Notice from '../../components/ui/Notice.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { rules } from '../../lib/validation.js'
import { cleanupOldRecords, saveContact } from '../../services/admin.js'
import { getContact, getDeliverySettings } from '../../services/settings.js'

const keys = ['phone', 'whatsapp', 'email', 'address', 'hours']

function ContactForm({ initial }) {
  const notify = useToast()
  const [form, setForm] = useState(() => Object.fromEntries(keys.map((k) => [k, initial[k] ?? ''])))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const field = (name) => ({ value: form[name], error: errors[name], onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setErrors({}) } })

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    if (form.email.trim() && rules.email(form.email)) found.email = rules.email(form.email)
    if (rules.optionalMobile(form.whatsapp)) found.whatsapp = rules.optionalMobile(form.whatsapp)
    if (form.phone.trim() && !/^[+\d][\d\s-]{7,16}$/.test(form.phone.trim())) found.phone = 'Enter a phone number'
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    setFailure('')
    try {
      await saveContact(Object.fromEntries(keys.map((k) => [k, form[k].trim() || null])))
      notify('Contact details saved', { to: '/contact', label: 'View page' })
    } catch (err) {
      setFailure(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="panel max-w-2xl p-5 sm:p-7">
      <h2 className="text-heading">Contact details</h2>
      <p className="mt-1 mb-6 text-muted">Shown on the Contact us page. Empty ones are left out.</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" type="tel" optional {...field('phone')} />
        <Field label="WhatsApp" type="tel" optional {...field('whatsapp')} />
        <Field label="Email" type="email" optional className="sm:col-span-2" {...field('email')} />
        <Field label="Shop address" as="textarea" rows={3} maxLength={300} optional className="sm:col-span-2" {...field('address')} />
        <Field label="Opening hours" optional maxLength={120} className="sm:col-span-2" {...field('hours')} />
      </div>
      {failure && <Notice role="alert" title="The details were not saved" className="mt-5">{failure}</Notice>}
      <Button type="submit" disabled={busy} className="mt-6">{busy ? 'Saving...' : 'Save contact details'}</Button>
    </form>
  )
}

function MaintenanceCard() {
  const notify = useToast()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')

  const runCleanup = async () => {
    setBusy(true)
    setError('')
    try {
      const result = await cleanupOldRecords(90)
      setSummary(result)
      setConfirming(false)
      notify('Old logs cleaned up.')
    } catch (err) {
      setError(err?.message || 'Could not clean up old records.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel space-y-4 p-6">
      <div>
        <h2 className="text-base font-semibold">Storage and database maintenance</h2>
        <p className="mt-1 text-sm text-muted">Remove contact messages, webhook logs, and empty guest carts older than 90 days to keep database usage light. Orders, customers, and products are never deleted.</p>
      </div>
      {error && <Notice role="alert" title="Could not clean up">{error}</Notice>}
      {summary && (
        <Notice title="Cleanup complete">
          Cleaned up {summary.contactsRemoved ?? 0} old contact messages, {summary.webhooksRemoved ?? 0} webhook logs, and {summary.emptyCartsRemoved ?? 0} empty carts.
        </Notice>
      )}
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line/80 bg-ivory/80 p-3.5 text-sm">
          <span className="flex-1 text-charcoal">Remove records older than 90 days now?</span>
          <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirming(false)} className="!min-h-10 !px-5 !py-2 !text-sm">Cancel</Button>
          <Button type="button" disabled={busy} onClick={runCleanup} className="!min-h-10 !px-5 !py-2 !text-sm">{busy ? 'Cleaning...' : 'Confirm cleanup'}</Button>
        </div>
      ) : (
        <Button type="button" variant="outline" onClick={() => setConfirming(true)} className="!min-h-10 !px-5 !py-2 !text-sm">
          Clean up old logs (90+ days)
        </Button>
      )}
    </section>
  )
}

const loadAllSettings = async () => {
  const [contact, delivery] = await Promise.all([getContact(), getDeliverySettings()])
  return { contact, delivery }
}

export default function AdminSettings() {
  const state = useAsync(loadAllSettings, 'admin-settings')
  return (
    <>
      <AdminHeading title="Settings" />
      <div className="space-y-8">
        <AdminCredentialsCard />
        <AsyncView state={state}>
          {({ contact, delivery }) => (
            <div className="space-y-8">
              <DeliverySettingsCard initial={delivery} />
              <ContactForm initial={contact} />
            </div>
          )}
        </AsyncView>
        <MaintenanceCard />
      </div>
    </>
  )
}
