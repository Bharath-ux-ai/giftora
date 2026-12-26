import { useState } from 'react'
import { useForm } from '../../hooks/useForm.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'

export default function Newsletter() {
  const [submitted, setSubmitted] = useState(false)
  const { field, formRef, handleSubmit } = useForm({ email: '' }, { email: 'email' })
  return (
    <section aria-labelledby="news-title" className="border-t border-line">
      <div className="page grid gap-x-16 gap-y-6 py-14 lg:grid-cols-2 lg:items-center lg:py-16">
        <div>
          <h2 id="news-title" className="text-heading">Hear about festive hampers first</h2>
          <p className="mt-2 text-muted">An occasional email when a new seasonal collection opens.</p>
        </div>
        <div>
          <form ref={formRef} noValidate onSubmit={handleSubmit(() => setSubmitted(true))} className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field label="Email address" type="email" autoComplete="email" className="flex-1" {...field('email')} />
            <Button type="submit" className="sm:mt-[1.9rem]">Sign up</Button>
          </form>
          <p role="status" className="mt-2 text-[0.9375rem] text-muted">
            {submitted && 'Email sign-up is not open yet, so your address was not saved. Please try again after launch.'}
          </p>
        </div>
      </div>
    </section>
  )
}
