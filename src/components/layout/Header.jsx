import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCart } from '../../context/CartContext.jsx'
import { useWishlist } from '../../context/WishlistContext.jsx'
import { categories } from '../../data/categories.js'
import Drawer from '../ui/Drawer.jsx'
import Icon from '../ui/Icon.jsx'
import SearchForm from './SearchForm.jsx'
import Wordmark from './Wordmark.jsx'

const iconButton = 'relative grid size-9 sm:size-11 place-items-center rounded-full transition-all duration-150 hover:bg-blush active:scale-90 active:bg-blush'
const iconNavClass = ({ isActive }) => `${iconButton} ${isActive ? 'bg-blush text-pink ring-1 ring-satin' : ''}`
const navLabels = {
  'pichwai-festive': 'Pichwai',
  'tin-boxes': 'Tin Boxes',
  'gift-hampers': 'Gift Boxes',
  personalized: 'Customized',
  'wedding-favors': 'Return Favors',
  'kids-gifts': 'Kids Gifts',
}
const shortName = (slug, name) => navLabels[slug] ?? name.replace(/ (Hampers|Gifts)$/, '')
const navLink = 'nav-link'

function Count({ value, accent = 'bg-charcoal' }) {
  if (!value) return null
  return <span key={value} aria-hidden="true" className={`count-pop absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.625rem] font-bold text-white tabular-nums ${accent}`}>{value}</span>
}

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { user, profile } = useAuth()
  const { count } = useCart()
  const { ids } = useWishlist()
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper lg:bg-paper/95 lg:backdrop-blur-md">
      <div className="border-b border-[#efc3d5] bg-satin text-xs text-charcoal sm:text-sm">
        <div className="page flex flex-wrap items-center justify-center gap-x-6 gap-y-1 py-2 md:justify-between">
          <p className="text-center font-medium">Curated With Love in Bellari · Delivering across Karnataka &amp; Tamil Nadu</p>
          <div className="hidden items-center gap-5 text-charcoal/80 md:flex">
            <Link to="/track-order" className="transition-colors hover:text-blue hover:underline hover:decoration-pink hover:underline-offset-4">Track order</Link>
            <Link to="/account/orders" className="transition-colors hover:text-blue hover:underline hover:decoration-pink hover:underline-offset-4">My orders</Link>
            <Link to="/contact" className="transition-colors hover:text-blue hover:underline hover:decoration-pink hover:underline-offset-4">Need help?</Link>
          </div>
        </div>
      </div>
      <div className="page flex h-16 items-center justify-between gap-2 sm:gap-3 lg:h-20">
        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          <button type="button" className={`${iconButton} -ml-1.5 lg:hidden`} onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <Wordmark />
        </div>

        <nav aria-label="Main" className="hidden items-center gap-5 lg:flex xl:gap-7">
          <NavLink to="/shop" className={navLink}>Shop all</NavLink>
          {categories.map((c) => <NavLink key={c.slug} to={`/category/${c.slug}`} className={navLink}>{shortName(c.slug, c.name)}</NavLink>)}
        </nav>

        <div className="-mr-1 flex shrink-0 items-center justify-end gap-0.5 sm:-mr-1.5 sm:gap-1.5">
          <NavLink
            to="/track-order"
            className={({ isActive }) =>
              `hidden min-[420px]:inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-150 active:scale-95 sm:px-3.5 sm:text-[0.8125rem] ${
                isActive ? 'border-blue bg-sky text-blue' : 'border-line bg-ivory text-charcoal hover:border-pink hover:bg-blush'
              }`
            }
          >
            <Icon name="package" size={16} />
            <span className="lg:hidden">Track</span>
            <span className="hidden lg:inline">Track order</span>
          </NavLink>
          <button
            type="button"
            className={`${iconButton} ${searchOpen ? 'bg-blush text-pink rotate-90' : ''}`}
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-controls="site-search"
            aria-label="Search"
          >
            <Icon name={searchOpen ? 'close' : 'search'} size={20} />
          </button>
          <NavLink to="/account" className={({ isActive }) => `${iconNavClass({ isActive })} max-sm:hidden`} aria-label={user ? `My account (${profile?.fullName || user.email})` : 'Account'}>
            <Icon name="user" size={20} />
            {user && <span aria-hidden="true" className="absolute top-2 right-2 size-2 rounded-full bg-pink" />}
          </NavLink>
          <NavLink to="/wishlist" className={iconNavClass} aria-label={`Wishlist, ${ids.length} saved`}><Icon name="heart" size={20} /><Count value={ids.length} accent="bg-pink" /></NavLink>
          <NavLink to="/cart" className={iconNavClass} aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}><Icon name="bag" size={20} /><Count value={count} accent="bg-blue" /></NavLink>
        </div>
      </div>

      {searchOpen && (
        <div id="site-search" className="search-drop absolute inset-x-0 top-full border-b border-line bg-paper py-6 shadow-sm">
          <div className="page"><SearchForm autoFocus onDone={() => setSearchOpen(false)} className="mx-auto max-w-3xl" /></div>
        </div>
      )}

      <Drawer open={menuOpen} onClose={closeMenu} title="Menu">
        <nav aria-label="Mobile" className="flex flex-col">
          <Link to="/track-order" onClick={closeMenu} className="drawer-item mb-3 flex items-center gap-2.5 rounded-xl border border-line bg-paper px-4 py-3 font-medium text-charcoal transition-all duration-150 hover:border-pink hover:bg-blush active:scale-[0.98]">
            <Icon name="package" size={18} className="text-blue" />
            <span>Track an order</span>
          </Link>
          {[{ slug: 'shop', name: 'Shop all', to: '/shop' }, ...categories].map((c, idx) => (
            <Link key={c.slug} to={c.to ?? `/category/${c.slug}`} onClick={closeMenu} style={{ animationDelay: `${(idx + 1) * 35}ms` }} className="drawer-item border-b border-line/70 py-3.5 font-display text-xl transition-all duration-150 hover:translate-x-1 hover:text-blue active:scale-[0.98]">{c.name}</Link>
          ))}
          <div className="mt-6 flex flex-col text-muted">
            {[['/account', 'My account'], ['/account/orders', 'My orders'], ['/contact', 'Contact us'], ['/faq', 'FAQ']].map(([to, label], idx) => (
              <Link key={to} to={to} onClick={closeMenu} style={{ animationDelay: `${(idx + 8) * 35}ms` }} className="drawer-item py-2.5 transition-all duration-150 hover:translate-x-1 hover:text-pink active:scale-[0.98]">{label}</Link>
            ))}
          </div>
        </nav>
      </Drawer>
    </header>
  )
}
