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
import { saveContact } from '../../services/admin.js'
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
      </div>
    </>
  )
}
