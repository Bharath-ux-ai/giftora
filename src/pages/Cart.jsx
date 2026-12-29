import { useEffect } from 'react'
import CartLine from '../components/cart/CartLine.jsx'
import CartTotals from '../components/cart/CartTotals.jsx'
import NoteCard from '../components/gift/NoteCard.jsx'
import NoteFields from '../components/gift/NoteFields.jsx'
import Button from '../components/ui/Button.jsx'
import LoadError from '../components/ui/LoadError.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useCartDetails } from '../hooks/useCartDetails.js'
import { useSeo } from '../hooks/useSeo.js'
import { isSupabaseConfigured } from '../lib/supabase.js'
import { listAddresses } from '../services/auth.js'
import { getDeliverySettings } from '../services/settings.js'

export default function Cart() {
  useSeo({ title: 'Your cart', noindex: true })
  const { loading: authLoading, user } = useAuth()
  const { note, setNote } = useCart()
  const { status, retry, lines, subtotal, hasProblem } = useCartDetails()
  const mustSignIn = isSupabaseConfigured && !authLoading && !user

  useEffect(() => {
    getDeliverySettings().catch(() => {})
    if (user?.id) listAddresses(user.id).catch(() => {})
  }, [user?.id])

  if (status === 'error') return <LoadError onRetry={retry} />
  if (status === 'loading') return <div role="status" className="page animate-pulse py-20"><span className="sr-only">Loading cart</span><div className="h-64 bg-line" /></div>
  if (lines.length === 0) {
    return <StateMessage as="h1" title="Your cart is empty" action={<Button to="/shop">Shop all gifts</Button>}>Gifts you add will wait here, even if you close the page.</StateMessage>
  }

  return (
    <>
      <PageHeader title="Your cart" />
      <div className="page grid gap-14 pt-10 pb-24 lg:grid-cols-[1fr_23rem] lg:gap-16 xl:gap-20">
        <div>
          <ul className="divide-y divide-line border-b border-line">{lines.map((line) => <CartLine key={line.lineKey} line={line} />)}</ul>
          <section aria-labelledby="cart-note" className="mt-14">
            <h2 id="cart-note" className="text-heading">Gift note</h2>
            <p className="mt-2 mb-7 text-muted">One handwritten card goes with the order.</p>
            <div className="grid items-start gap-10 xl:grid-cols-2">
              <NoteFields note={note} onChange={setNote} />
              <NoteCard note={note} />
            </div>
          </section>
        </div>
        <aside aria-label="Order summary" className="panel self-start p-7 lg:sticky lg:top-28">
          <h2 className="mb-5 text-heading">Order summary</h2>
          <CartTotals subtotal={subtotal} />
          {hasProblem
            ? <><Button disabled className="mt-7 w-full">Go to checkout</Button><p className="mt-3 text-[0.9375rem] text-danger">Fix the items marked in your cart first.</p></>
            : mustSignIn
              ? <><Button to="/login" state={{ from: '/checkout' }} className="mt-7 w-full">Sign in to checkout</Button><p className="mt-3 text-sm text-muted">Please sign in or create an account to purchase — your cart stays saved.</p></>
              : <Button to="/checkout" className="mt-7 w-full">Go to checkout</Button>}
        </aside>
      </div>
    </>
  )
}
