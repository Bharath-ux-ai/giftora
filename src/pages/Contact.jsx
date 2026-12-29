import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { buildWhatsAppUrl } from '../components/ui/WhatsAppButton.jsx'
import { store } from '../config/store.js'
import { useAsync } from '../hooks/useAsync.js'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'
import { submitContactMessage } from '../services/contact.js'
import { getContact, peekContact } from '../services/settings.js'

const labels = { email: 'Email', phone: 'Phone', whatsapp: 'WhatsApp', address: 'Address', hours: 'Hours' }

function ContactValue({ name, value }) {
  if (name === 'whatsapp') {
    const href = buildWhatsAppUrl(value, 'Hi Wrapbloom, I have a question about a gift hamper.')
    return <a href={href} target="_blank" rel="noreferrer" className="link">+91 {value.replace(/^91/, '')} · Chat on WhatsApp</a>
  }
  if (name === 'phone') {
    const clean = value.replace(/\D/g, '')
    return <a href={`tel:+${clean.length === 10 ? `91${clean}` : clean}`} className="link">{value}</a>
  }
  if (name === 'email') {
    return <a href={`mailto:${value}`} className="link break-all">{value}</a>
  }
  return <span className="whitespace-pre-line">{value}</span>
}

function ContactDetails() {
  const { status, data } = useAsync(getContact, 'contact', peekContact())
  if (status === 'loading') return <div aria-hidden="true" />
  const known = Object.entries(data ?? store.contact).filter(([, value]) => value)
  if (known.length === 0) return <Notice title="Need a quick answer?">Reach us on WhatsApp or use the contact form and our team will reply promptly.</Notice>
  return (
    <dl className="space-y-4">
      {known.map(([key, value]) => (
        <div key={key}>
          <dt className="text-muted">{labels[key]}</dt>
          <dd className="text-lg"><ContactValue name={key} value={value} /></dd>
        </div>
      ))}
    </dl>
  )
}

export default function Contact() {
  useSeo({ title: 'Contact us', description: 'Questions about a gift hamper, a corporate order or a delivery in Karnataka & Tamil Nadu.' })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [website, setWebsite] = useState('')
  const { field, formRef, handleSubmit, setValue } = useForm({ name: '', email: '', message: '' }, { name: 'name', email: 'email', message: 'message' })

  const submit = handleSubmit(async (values) => {
    setBusy(true)
    setSent(false)
    setError('')
    try {
      await submitContactMessage({ ...values, website })
      setSent(true)
      setValue('message', '')
    } catch (e) {
      setError(e.message || 'Could not send your message')
    } finally {
      setBusy(false)
    }
  })

  return (
    <>
      <PageHeader title="Contact us">Ask about a gift, a delivery or a larger order for work.</PageHeader>
      <div className="page grid gap-14 pt-10 pb-24 lg:grid-cols-[1.4fr_1fr] lg:gap-24">
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          <div aria-hidden="true" className="hidden">
            <label>
              Company website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>
          <Field label="Your name" autoComplete="name" {...field('name')} />
          <Field label="Email" type="email" autoComplete="email" {...field('email')} />
          <Field label="Message" as="textarea" rows={6} maxLength={2000} className="sm:col-span-2" {...field('message')} />
          <Button type="submit" disabled={busy} className="sm:justify-self-start">{busy ? 'Sending...' : 'Send message'}</Button>
          <div role="status" className="sm:col-span-2">
            {error && <Notice role="alert" title="Message not sent">{error}</Notice>}
            {sent && <Notice title="Message received">Thank you — we’ve saved your message and our Bellari team will reply shortly.</Notice>}
          </div>
        </form>
        <ContactDetails />
      </div>
    </>
  )
}
