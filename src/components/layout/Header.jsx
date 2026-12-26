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

const iconButton = 'relative grid size-11 place-items-center transition-colors rounded-full hover:bg-blush'
const shortName = (name) => name.replace(/ (Hampers|Gifts)$/, '')
const navLink = ({ isActive }) =>
  `border-b py-2 text-[0.9375rem] font-medium whitespace-nowrap transition-colors hover:border-pink ${isActive ? 'border-pink text-charcoal' : 'border-transparent text-charcoal'}`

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
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="page flex h-16 items-center justify-between gap-4 lg:h-20">
        <div className="flex items-center gap-1">
          <button type="button" className={`${iconButton} -ml-2.5 xl:hidden`} onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <Wordmark />
        </div>
        <nav aria-label="Main" className="hidden gap-7 xl:flex">
          <NavLink to="/shop" className={navLink}>Shop all</NavLink>
          {categories.map((c) => <NavLink key={c.slug} to={`/category/${c.slug}`} className={navLink}>{shortName(c.name)}</NavLink>)}
        </nav>
        <div className="-mr-2.5 flex items-center justify-end gap-1">
          <button
            type="button"
            className={iconButton}
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-controls="site-search"
            aria-label="Search"
          >
            <Icon name={searchOpen ? 'close' : 'search'} size={20} />
          </button>
          <Link to="/account" className={`${iconButton} max-sm:hidden`} aria-label={user ? `My account (${profile?.fullName || user.email})` : 'Account'}>
            <Icon name="user" size={20} />
            {user && <span aria-hidden="true" className="absolute top-2.5 right-2 size-2 rounded-full bg-pink" />}
          </Link>
          <Link to="/wishlist" className={iconButton} aria-label={`Wishlist, ${ids.length} saved`}><Icon name="heart" size={20} /><Count value={ids.length} accent="bg-pink" /></Link>
          <Link to="/cart" className={iconButton} aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}><Icon name="bag" size={20} /><Count value={count} accent="bg-blue" /></Link>
        </div>
      </div>

      {searchOpen && (
        <div id="site-search" className="absolute inset-x-0 top-full border-b border-line bg-paper py-6">
          <div className="page"><SearchForm autoFocus onDone={() => setSearchOpen(false)} className="mx-auto max-w-3xl" /></div>
        </div>
      )}

      <Drawer open={menuOpen} onClose={closeMenu} title="Menu">
        <nav aria-label="Mobile" className="flex flex-col">
          {[{ slug: 'shop', name: 'Shop all', to: '/shop' }, ...categories].map((c) => (
            <Link key={c.slug} to={c.to ?? `/category/${c.slug}`} onClick={closeMenu} className="border-b border-line/70 py-3.5 font-display text-xl transition-colors hover:text-blue">{c.name}</Link>
          ))}
          <div className="mt-6 flex flex-col text-muted">
            {[['/account', 'My account'], ['/account/orders', 'My orders'], ['/track-order', 'Track an order'], ['/contact', 'Contact us'], ['/faq', 'FAQ']].map(([to, label]) => (
              <Link key={to} to={to} onClick={closeMenu} className="py-2.5 transition-colors hover:text-pink">{label}</Link>
            ))}
          </div>
        </nav>
      </Drawer>
    </header>
  )
}
