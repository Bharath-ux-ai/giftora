import { useEffect, useRef, useState } from 'react'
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
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { useCartDetails } from '../hooks/useCartDetails.js'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'
import { calculateCheckoutTotals, DEFAULT_DELIVERY_SETTINGS } from '../lib/checkoutPricing.js'
import { formatMoney } from '../lib/money.js'
import { listAddresses, peekAddresses } from '../services/auth.js'
import { createCodOrder } from '../services/orders.js'
import { getDeliverySettings, peekDeliverySettings } from '../services/settings.js'

const schema = { name: 'name', mobile: 'mobile', email: 'email', address: 'address', city: 'city', state: 'state', pin: 'pin' }

function OrderConfirmed({ order, email }) {
  return (
    <div className="page py-16 lg:py-24">
      <div className="panel mx-auto max-w-2xl p-7 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue">Order confirmed</p>
        <h1 className="mt-2 text-title">Thank you for your order</h1>
        <p className="mt-3 text-muted">
          Order <strong className="font-semibold text-charcoal">{order.orderNumber}</strong> has been placed for Cash on Delivery.
        </p>

        <dl className="mt-6 space-y-2.5 border-y border-line py-5 text-[0.9375rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Order number</dt>
            <dd className="font-semibold tabular-nums">{order.orderNumber}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Payment method</dt>
            <dd>Cash on delivery (unpaid)</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Amount payable on delivery</dt>
            <dd className="font-semibold tabular-nums">{formatMoney(order.total)}</dd>
          </div>
        </dl>

        <p className="mt-5 text-[0.9375rem] text-muted">
          {order.emailSent
            ? `Confirmation email sent to ${email}.`
            : `Your order is saved under ${order.orderNumber}. Keep this number for tracking.`}
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <Button to="/track-order" className="w-full whitespace-nowrap !px-4 text-sm sm:text-[0.9375rem]">Track order</Button>
          <Button to="/account/orders" variant="outline" className="w-full whitespace-nowrap !px-4 text-sm sm:text-[0.9375rem]">My orders</Button>
          <Button to="/shop" variant="outline" className="w-full whitespace-nowrap !px-4 text-sm sm:text-[0.9375rem]">Continue shopping</Button>
        </div>
      </div>
    </div>
  )
}

function CheckoutForm({ initial, savedAddresses, settings, lines, subtotal, note, setNote, onOrderPlaced }) {
  const notify = useToast()
  const { values, setValue, field, formRef, handleSubmit } = useForm(initial, schema)
  const [payment, setPayment] = useState(store.features.onlinePayments ? 'upi' : 'cod')
  const [selectedAddressId, setSelectedAddressId] = useState(initial.addressId ?? '')
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [checked, setChecked] = useState(false)
  const idempotencyRef = useRef(crypto.randomUUID())

  const totals = calculateCheckoutTotals({
    subtotal,
    pin: values.pin,
    paymentMethod: payment,
    settings,
  })

  const applyAddress = (addr) => {
    setSelectedAddressId(addr.id)
    setValue('name', addr.recipientName)
    setValue('mobile', addr.phone)
    setValue('address', addr.line2 ? `${addr.line1}, ${addr.line2}` : addr.line1)
    setValue('city', addr.city)
    setValue('state', addr.state)
    setValue('pin', addr.pinCode)
    setChecked(false)
    setSubmitError('')
  }

  const pinEntered = /^\d{6}$/.test(values.pin.trim())
  const outOfDeliveryArea = pinEntered && !totals.deliveryEligible

  const submit = handleSubmit(async (formValues) => {
    setSubmitError('')
    if (!store.features.checkout) {
      setChecked(true)
      return
    }
    if (!totals.deliveryEligible) {
      setSubmitError('We deliver only in Karnataka and Tamil Nadu for now.')
      return
    }
    if (payment !== 'cod') {
      setSubmitError('UPI, card, and net banking payments are coming soon. Please select Cash on delivery to place your order.')
      return
    }
    if (!totals.codEligible) {
      setSubmitError(
        settings.codEnabled
          ? `Cash on delivery is available for PIN codes starting with ${settings.codAllowedPinPrefixes.join(', ')}.`
          : 'Cash on delivery is currently turned off.',
      )
      return
    }

    setBusy(true)
    try {
      const order = await createCodOrder({
        idempotencyKey: idempotencyRef.current,
        paymentMethod: 'cod',
        customer: {
          name: formValues.name,
          mobile: formValues.mobile,
          email: formValues.email,
        },
        shippingAddress: {
          line1: formValues.address,
          line2: '',
          city: formValues.city,
          state: formValues.state,
          pinCode: formValues.pin,
        },
        giftNote: note,
        instructions: formValues.instructions,
        items: lines.map((l) => ({
          productId: l.product.id,
          variantId: l.variant.id,
          qty: l.qty,
          ...(l.personalization ? { personalization: l.personalization } : {}),
        })),
      })
      idempotencyRef.current = crypto.randomUUID()
      notify(`Order ${order.orderNumber} placed`)
      onOrderPlaced(order, formValues.email.trim())
    } catch (e) {
      setSubmitError(e.message || 'Could not place your order')
    } finally {
      setBusy(false)
    }
  })

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      onChange={() => { setChecked(false); setSubmitError('') }}
      className="page grid gap-14 pt-10 pb-24 lg:grid-cols-[1fr_24rem] lg:gap-20"
    >
      <div className="space-y-12">
        {savedAddresses.length > 0 && (
          <section aria-labelledby="saved-addr-title" className="border-b border-line pb-8">
            <h2 id="saved-addr-title" className="mb-3 font-display text-heading">Saved addresses</h2>
            <div className="flex flex-wrap gap-3">
              {savedAddresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => applyAddress(addr)}
                  className={`border px-4 py-2.5 text-left text-sm transition-colors ${selectedAddressId === addr.id ? 'border-blue bg-sky/40' : 'border-line bg-paper hover:border-charcoal'}`}
                >
                  <span className="block font-medium">{addr.label} — {addr.recipientName}</span>
                  <span className="text-muted">{addr.city} {addr.pinCode}</span>
                </button>
              ))}
            </div>
          </section>
        )}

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
            <Field label="State" as="select" autoComplete="address-level1" {...field('state')}>
              {settings.allowedStates.map((s) => <option key={s}>{s}</option>)}
            </Field>
            <Field label="Delivery instructions" optional as="textarea" rows={2} maxLength={300} className="sm:col-span-2" {...field('instructions')} />
          </div>
        </fieldset>

        <fieldset className="border-b border-line pb-10">
          <legend className="mb-5 font-display text-heading">3. Gift note</legend>
          <NoteFields note={note} onChange={setNote} />
        </fieldset>

        <div>
          <PaymentOptions
            value={payment}
            onChange={setPayment}
            codEnabled={settings.codEnabled}
            codEligible={totals.codEligible}
            codFee={settings.codFee}
            codPrefixes={settings.codAllowedPinPrefixes}
            onlineEnabled={store.features.onlinePayments}
          />
          {outOfDeliveryArea && (
            <p role="alert" className="mt-3 text-sm text-danger">
              We deliver only in Karnataka and Tamil Nadu for now.
            </p>
          )}
          {!outOfDeliveryArea && settings.codEnabled && !totals.codEligible && (
            <p className="mt-3 text-sm text-danger">
              Cash on delivery is available for PIN codes starting with {settings.codAllowedPinPrefixes.join(', ')}.
            </p>
          )}
        </div>
      </div>

      <aside aria-label="Order summary" className="panel self-start p-7 lg:sticky lg:top-28">
        <h2 className="mb-5 text-heading">Order summary</h2>
        <ul className="mb-6 space-y-3 border-b border-line pb-6">
          {lines.map((l) => (
            <li key={l.lineKey} className="flex justify-between gap-6">
              <span>
                {l.product.name}{l.product.variants.length > 1 && `, ${l.variant.name}`} <span className="whitespace-nowrap text-muted">×&nbsp;{l.qty}</span>
                {l.personalization && <span className="block text-sm text-muted">{l.product.personalizationLabel || 'Personalization'}: “{l.personalization}”</span>}
              </span>
              <span className="tabular-nums">{formatMoney(l.total)}</span>
            </li>
          ))}
        </ul>
        <CartTotals
          subtotal={subtotal}
          deliveryFee={totals.deliveryFee}
          codFee={totals.codFee}
          total={totals.total}
        />
        {settings.freeShippingThreshold != null && subtotal < settings.freeShippingThreshold && (
          <p className="mt-3 text-sm text-muted">
            Add {formatMoney(settings.freeShippingThreshold - subtotal)} more for free delivery.
          </p>
        )}
        {!store.features.checkout && (
          <p className="mt-6 text-[0.9375rem] text-muted">
            Online checkout is temporarily offline. Please reach us on WhatsApp to place your order.
          </p>
        )}
        {submitError && (
          <Notice role="alert" title="Could not place order" className="mt-5">{submitError}</Notice>
        )}
        <Button type="submit" disabled={busy || outOfDeliveryArea} className="mt-6 w-full">
          {!store.features.checkout
            ? 'Check my details'
            : outOfDeliveryArea
              ? 'Outside Karnataka & Tamil Nadu delivery area'
              : payment !== 'cod' && !store.features.onlinePayments
                ? 'Coming soon · Select COD'
                : busy
                  ? 'Placing order...'
                  : `Place COD order · ${formatMoney(totals.total)}`}
        </Button>
        <div role="status" className="mt-4">
          {checked && <Notice title="Your details look right">Checkout is temporarily unavailable. Reach us on WhatsApp to complete your order.</Notice>}
        </div>
        <Link to="/cart" className="link mt-5 inline-block text-[0.9375rem]">Back to cart</Link>
      </aside>
    </form>
  )
}

export default function Checkout() {
  useSeo({ title: 'Checkout', noindex: true })
  const { configured, loading: authLoading, user, profile } = useAuth()
  const { note, setNote, clear } = useCart()
  const { status, retry, lines, subtotal, hasProblem } = useCartDetails()
  const settingsState = useAsync(getDeliverySettings, 'checkout-delivery-settings', peekDeliverySettings())
  const initialAddresses = user?.id ? peekAddresses(user.id) : undefined
  const [savedAddresses, setSavedAddresses] = useState(() => initialAddresses ?? [])
  const [addrLoadedFor, setAddrLoadedFor] = useState(() => (initialAddresses !== undefined ? user.id : null))
  const [confirmed, setConfirmed] = useState(null)

  useEffect(() => {
    let cancelled = false
    if (!user?.id) {
      setSavedAddresses([])
      setAddrLoadedFor('anon')
      return
    }
    listAddresses(user.id)
      .then((list) => {
        if (!cancelled) {
          setSavedAddresses(list)
          setAddrLoadedFor(user.id)
        }
      })
      .catch(() => {
        if (!cancelled) setAddrLoadedFor(user.id)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  if (confirmed) {
    return <OrderConfirmed order={confirmed.order} email={confirmed.email} />
  }

  if (configured && authLoading) {
    return <div role="status" className="page animate-pulse py-20"><span className="sr-only">Checking sign in</span><div className="h-96 bg-line" /></div>
  }
  if (configured && !user) {
    return (
      <StateMessage
        as="h1"
        title="Sign in to complete your order"
        action={
          <div className="flex flex-wrap justify-center gap-4">
            <Button to="/login" state={{ from: '/checkout' }}>Sign in</Button>
            <Button to="/register" state={{ from: '/checkout' }} variant="outline">Create account</Button>
          </div>
        }
      >
        Please sign in or create a free account before purchasing. Your cart and gift note stay saved.
      </StateMessage>
    )
  }

  if (status === 'error') return <LoadError onRetry={retry} />
  if (status === 'loading' || settingsState.status === 'loading' || (user && addrLoadedFor !== user.id)) {
    return <div role="status" className="page animate-pulse py-20"><span className="sr-only">Loading checkout</span><div className="h-96 bg-line" /></div>
  }
  if (lines.length === 0) return <StateMessage as="h1" title="Your cart is empty" action={<Button to="/shop">Shop all gifts</Button>}>Add a gift before checking out.</StateMessage>
  if (hasProblem) return <StateMessage as="h1" title="Some items need attention" action={<Button to="/cart">Review your cart</Button>}>Stock changed for something in your cart.</StateMessage>

  const settings = settingsState.data ?? DEFAULT_DELIVERY_SETTINGS
  const preferred = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0]
  const initial = {
    addressId: preferred?.id ?? '',
    name: preferred?.recipientName || profile?.fullName || '',
    mobile: preferred?.phone || profile?.phone || '',
    email: user?.email || '',
    address: preferred ? (preferred.line2 ? `${preferred.line1}, ${preferred.line2}` : preferred.line1) : '',
    city: preferred?.city || '',
    state: preferred?.state || settings.allowedStates[0] || store.deliveryStates[0],
    pin: preferred?.pinCode || '',
    instructions: '',
  }

  return (
    <>
      <PageHeader title="Checkout" />
      <CheckoutForm
        key={`${user?.id ?? 'guest'}-${preferred?.id ?? 'none'}`}
        initial={initial}
        savedAddresses={savedAddresses}
        settings={settings}
        lines={lines}
        subtotal={subtotal}
        note={note}
        setNote={setNote}
        onOrderPlaced={(order, email) => {
          clear()
          setConfirmed({ order, email })
        }}
      />
    </>
  )
}
