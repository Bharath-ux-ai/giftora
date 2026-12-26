import { Link } from 'react-router'
import { brand } from '../../config/brand.js'
import { store } from '../../config/store.js'
import { categories } from '../../data/categories.js'

const columns = [
  { title: 'Shop', links: [['/shop', 'Shop all'], ...categories.map((c) => [`/category/${c.slug}`, c.name])] },
  { title: 'Your orders', links: [['/account', 'My account'], ['/account/orders', 'My orders'], ['/track-order', 'Track an order'], ['/wishlist', 'Wishlist']] },
  { title: 'Help', links: [['/contact', 'Contact us'], ['/faq', 'FAQ'], ['/shipping-returns', 'Shipping and returns'], ['/privacy', 'Privacy policy'], ['/terms', 'Terms and conditions']] },
]

export default function Footer() {
  const social = Object.entries(store.social).filter(([, url]) => url)
  return (
    <footer className="on-dark bg-charcoal text-white">
      <div className="page grid gap-12 py-16 sm:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr] lg:py-20">
        <div className="sm:col-span-3 lg:col-span-1">
          <p className="font-display text-3xl tracking-[0.12em]">{brand.name}</p>
          <p className="mt-4 max-w-xs text-white/85">
            Gift hampers for birthdays, milestones and teams across Coimbatore and Tamil Nadu.
          </p>
          {social.length > 0 && (
            <p className="mt-6 flex gap-5">{social.map(([name, url]) => <a key={name} href={url} rel="noreferrer" className="link capitalize">{name}</a>)}</p>
          )}
        </div>
        {columns.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-3 font-sans text-base font-semibold tracking-normal text-satin">{title}</h2>
            <ul className="space-y-1">
              {links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="inline-block py-1 text-[0.9375rem] text-white/85 transition-colors hover:text-white hover:underline hover:decoration-satin hover:underline-offset-4">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="page flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-white/20 py-6 text-sm text-white/80">
        <p>© {new Date().getFullYear()} {store.legal.businessName ?? brand.name}, Coimbatore, Tamil Nadu</p>
        <p>WhatsApp: <a href={`https://wa.me/91${store.contact.whatsapp}`} target="_blank" rel="noreferrer" className="underline decoration-satin/60 underline-offset-4 hover:text-white">+91 93453 64017</a></p>
      </div>
    </footer>
  )
}
