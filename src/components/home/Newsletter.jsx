import { useState } from 'react'
import { useForm } from '../../hooks/useForm.js'
import { subscribeNewsletter } from '../../services/contact.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import Reveal from '../ui/Reveal.jsx'

export default function Newsletter() {
  const [busy, setBusy] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [website, setWebsite] = useState('')
  const { field, formRef, handleSubmit, setValue } = useForm({ email: '' }, { email: 'email' })

  const submit = handleSubmit(async ({ email }) => {
    setBusy(true)
    setStatusMsg('')
    setErrorMsg('')
    try {
      const res = await subscribeNewsletter({ email, website })
      setStatusMsg(res?.alreadySubscribed ? 'You’re already on our festive updates list.' : 'Thank you — your email has been saved for seasonal collections.')
      setValue('email', '')
    } catch (e) {
      setErrorMsg(e.message || 'Could not save your email right now.')
    } finally {
      setBusy(false)
    }
  })

  return (
    <section aria-labelledby="news-title" className="border-t border-line">
      <div className="page grid gap-x-16 gap-y-6 py-14 lg:grid-cols-2 lg:items-center lg:py-16">
        <Reveal kind="fade">
          <h2 id="news-title" className="text-heading">Hear about festive hampers first</h2>
          <p className="mt-2 text-muted">An occasional email when a new seasonal collection opens.</p>
        </Reveal>
        <Reveal delay={80}>
          <form ref={formRef} noValidate onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div aria-hidden="true" className="hidden">
              <label>
                Website
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>
            <Field label="Email address" type="email" autoComplete="email" className="flex-1" {...field('email')} />
            <Button type="submit" disabled={busy} className="sm:mt-[1.9rem]">{busy ? 'Saving...' : 'Sign up'}</Button>
          </form>
          <p role="status" className={`mt-2 text-[0.9375rem] ${errorMsg ? 'text-danger' : 'text-muted'}`}>
            {errorMsg || statusMsg}
          </p>
        </Reveal>
      </div>
    </section>
  )
}
