import { useState } from 'react'
import { Link } from 'react-router'
import CartTotals from '../components/cart/CartTotals.jsx'
import PaymentOptions from '../components/cart/PaymentOptions.jsx'
import NoteFields from '../components/gift/NoteFields.jsx'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import LoadError from '../components/ui/LoadError.jsx'
import Notice from '../components/ui/Notice.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'
import { store } from '../config/store.js'
import { useCart } from '../context/CartContext.jsx'
import { useCartDetails } from '../hooks/useCartDetails.js'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'
import { formatMoney } from '../lib/money.js'

const blank = { name: '', mobile: '', email: '', address: '', city: '', state: store.deliveryStates[0], pin: '', instructions: '' }
const schema = { name: 'name', mobile: 'mobile', email: 'email', address: 'address', city: 'city', state: 'state', pin: 'pin' }

/**
 * Phase 1 collects and checks details in the browser only. Nothing is sent or saved.
 * Phase 4 replaces `setChecked(true)` with a call to the create-order Edge Function,
 * which must recalculate prices, stock, delivery and COD eligibility itself.
 */
export default function Checkout() {
  useSeo({ title: 'Checkout', noindex: true })
  const { note, setNote } = useCart()
  const { status, retry, lines, subtotal, hasProblem } = useCartDetails()
  const { field, formRef, handleSubmit } = useForm(blank, schema)
  const [payment, setPayment] = useState('upi')
  const [checked, setChecked] = useState(false)

  if (status === 'error') return <LoadError onRetry={retry} />
  if (status === 'loading') return <div role="status" className="page animate-pulse py-20"><span className="sr-only">Loading checkout</span><div className="h-96 bg-line" /></div>
  if (lines.length === 0) return <StateMessage as="h1" title="Your cart is empty" action={<Button to="/shop">Shop all gifts</Button>}>Add a gift before checking out.</StateMessage>
  if (hasProblem) return <StateMessage as="h1" title="Some items need attention" action={<Button to="/cart">Review your cart</Button>}>Stock changed for something in your cart.</StateMessage>

  return (
    <>
      <PageHeader title="Checkout" />
      <form ref={formRef} noValidate onSubmit={handleSubmit(() => setChecked(true))} onChange={() => setChecked(false)} className="page grid gap-14 pt-10 pb-24 lg:grid-cols-[1fr_24rem] lg:gap-20">
        <div className="space-y-12">
          <fieldset className="border-b border-line pb-10">
            <legend className="mb-5 font-display text-heading">1. Your details</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name" autoComplete="name" className="sm:col-span-2" {...field('name')} />
              <Field label="Mobile number" type="tel" autoComplete="tel-national" inputMode="tel" {...field('mobile')} />
              <Field label="Email" type="email" autoComplete="email" {...field('email')} />
            </div>
          </fieldset>
          <fieldset className="border-b border-line pb-10">
            <legend className="mb-5 font-display text-heading">2. Delivery address</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Address" as="textarea" rows={2} autoComplete="street-address" hint="House number, street and area" className="sm:col-span-2" {...field('address')} />
              <Field label="City or town" autoComplete="address-level2" {...field('city')} />
              <Field label="PIN code" autoComplete="postal-code" inputMode="numeric" maxLength={6} {...field('pin')} />
              <Field label="State" as="select" autoComplete="address-level1" {...field('state')}>{store.deliveryStates.map((s) => <option key={s}>{s}</option>)}</Field>
              <Field label="Delivery instructions" optional as="textarea" rows={2} maxLength={300} className="sm:col-span-2" {...field('instructions')} />
            </div>
          </fieldset>
          <fieldset className="border-b border-line pb-10">
            <legend className="mb-5 font-display text-heading">3. Gift note</legend>
            <NoteFields note={note} onChange={setNote} />
          </fieldset>
          <div>
            <PaymentOptions value={payment} onChange={setPayment} />
          </div>
        </div>
        <aside aria-label="Order summary" className="panel self-start p-7 lg:sticky lg:top-28">
          <h2 className="mb-5 text-heading">Order summary</h2>
          <ul className="mb-6 space-y-3 border-b border-line pb-6">
            {lines.map((l) => (
              <li key={l.variantId} className="flex justify-between gap-6">
                <span>{l.product.name}{l.product.variants.length > 1 && `, ${l.variant.name}`} <span className="whitespace-nowrap text-muted">×&nbsp;{l.qty}</span></span>
                <span className="tabular-nums">{formatMoney(l.total)}</span>
              </li>
            ))}
          </ul>
          <CartTotals subtotal={subtotal} />
          {!store.features.checkout && <p className="mt-6 text-[0.9375rem] text-muted">The store is not taking orders yet. You can check your details, but nothing is sent or charged.</p>}
          <Button type="submit" className="mt-6 w-full">Check my details</Button>
          <div role="status" className="mt-4">
            {checked && <Notice title="Your details look right">No order was placed. Your cart and note are saved on this device for when ordering opens.</Notice>}
          </div>
          <Link to="/cart" className="link mt-5 inline-block text-[0.9375rem]">Back to cart</Link>
        </aside>
      </form>
    </>
  )
}
