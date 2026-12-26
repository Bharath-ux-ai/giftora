import { store } from '../../config/store.js'
import Notice from '../ui/Notice.jsx'
import PageHeader from '../ui/PageHeader.jsx'

/** Shared frame for sign in, register and password recovery. */
export default function AuthPanel({ title, intro, children, footer, onSubmit, formRef }) {
  const ready = store.features.accounts
  return (
    <div className="pb-24">
      <PageHeader title={title}>{intro}</PageHeader>
      <div className="page mx-auto max-w-xl pt-10">
        {!ready && (
          <Notice title="Accounts need Supabase credentials" className="mb-8">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> to turn on customer accounts. You can still browse, save gifts and fill your cart.
          </Notice>
        )}
        <form ref={formRef} noValidate onSubmit={onSubmit ?? ((e) => e.preventDefault())} className="panel p-6 sm:p-8">
          <fieldset disabled={!ready} className="space-y-5 disabled:opacity-60">{children}</fieldset>
        </form>
        {footer && <p className="mt-6 text-muted">{footer}</p>}
      </div>
    </div>
  )
}
