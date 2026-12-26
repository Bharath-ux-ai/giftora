import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'

export default function TrackOrder() {
  useSeo({ title: 'Track an order', noindex: true })
  const [submitted, setSubmitted] = useState(false)
  const { field, formRef, handleSubmit } = useForm({ order: '', mobile: '' }, { order: 'orderNumber', mobile: 'mobile' })
  return (
    <div className="pb-24">
      <PageHeader title="Track an order">Use the order number and the mobile number given at checkout.</PageHeader>
      <div className="page pt-10">
        <form ref={formRef} noValidate onSubmit={handleSubmit(() => setSubmitted(true))} className="panel mx-auto max-w-xl space-y-5 p-6 sm:p-8">
          <Field label="Order number" autoComplete="off" {...field('order')} />
          <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" {...field('mobile')} />
          <Button type="submit" className="w-full">Track order</Button>
          <div role="status">{submitted && <Notice title="There is nothing to track yet">The store has not started taking orders, so no order numbers exist.</Notice>}</div>
        </form>
      </div>
    </div>
  )
}
