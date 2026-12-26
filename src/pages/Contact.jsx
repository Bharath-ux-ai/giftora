import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'
import { getContact } from '../services/settings.js'
import { store } from '../config/store.js'

const labels = { email: 'Email', phone: 'Phone', whatsapp: 'WhatsApp', address: 'Address', hours: 'Hours' }

function ContactDetails() {
  const { status, data } = useAsync(getContact, 'contact')
  if (status === 'loading') return <div aria-hidden="true" />
  const known = Object.entries(data ?? store.contact).filter(([, value]) => value)
  if (known.length === 0) return <Notice title="Contact details are on the way">Our phone number, email and address will be listed here before launch.</Notice>
  return <dl className="space-y-4">{known.map(([key, value]) => <div key={key}><dt className="text-muted">{labels[key]}</dt><dd className="text-lg whitespace-pre-line">{value}</dd></div>)}</dl>
}

export default function Contact() {
  useSeo({ title: 'Contact us', description: 'Questions about a gift hamper, a corporate order or a delivery in Tamil Nadu.' })
  const [submitted, setSubmitted] = useState(false)
  const { field, formRef, handleSubmit } = useForm({ name: '', email: '', message: '' }, { name: 'name', email: 'email', message: 'message' })
  return (
    <>
      <PageHeader title="Contact us">Ask about a gift, a delivery or a larger order for work.</PageHeader>
      <div className="page grid gap-14 pt-10 pb-24 lg:grid-cols-[1.4fr_1fr] lg:gap-24">
        <form ref={formRef} noValidate onSubmit={handleSubmit(() => setSubmitted(true))} className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name" autoComplete="name" {...field('name')} />
          <Field label="Email" type="email" autoComplete="email" {...field('email')} />
          <Field label="Message" as="textarea" rows={6} maxLength={2000} className="sm:col-span-2" {...field('message')} />
          <Button type="submit" className="sm:justify-self-start">Send message</Button>
          <div role="status" className="sm:col-span-2">{submitted && <Notice title="Your message was not sent">Messaging opens at launch. Your text is still in the form if you want to copy it.</Notice>}</div>
        </form>
        <ContactDetails />
      </div>
    </>
  )
}
