import { Fragment } from 'react'
import { Link } from 'react-router'
import { brand } from '../../config/brand.js'
import { useCart } from '../../context/CartContext.jsx'
import Button from '../ui/Button.jsx'
import Picture from '../ui/Picture.jsx'

const occasions = [
  ['/category/pichwai-festive', 'Pichwai & Festive'],
  ['/category/tin-boxes', 'Tin Boxes'],
  ['/category/gift-hampers', 'Gift Boxes'],
  ['/category/personalized', 'Customized Gifts'],
  ['/category/wedding-favors', 'Return Favors'],
  ['/category/kids-gifts', 'Kids & Wooden Toys'],
]

/**
 * Baby pink velvet panel beside the blue ribbon box, finished with a satin ribbon along the foot.
 * The name typed here appears on the enclosure card and is saved as the "To" line of the gift note.
 */
export default function Hero() {
  const { note, setNote } = useCart()
  const name = note.to.trim()
  return (
    <section>
      <div className="grid bg-blush bg-[radial-gradient(circle_at_15%_20%,#FFF7FA_0%,#FCE5EE_58%,#F7CEE0_100%)] text-charcoal lg:grid-cols-[5fr_6fr]">
        <div className="flex flex-col justify-center px-5 py-14 sm:px-8 lg:min-h-[38rem] lg:py-16 lg:pr-12 lg:pl-14 min-[90rem]:pl-[max(3.5rem,calc((100vw-90rem)/2+3.5rem))]">
          <span aria-hidden="true" className="mb-5 block h-[3px] w-11 bg-champagne" />
          <h1 className="max-w-[9em] font-bold text-hero text-charcoal">{brand.tagline.split(' ').map((word, i) => <Fragment key={i}><span className="whitespace-nowrap">{word}</span>{' '}</Fragment>)}</h1>
          <p className="mt-6 max-w-md text-lg text-charcoal/80">
            Gift hampers, Pichwai trays, tin boxes &amp; return favours crafted in Bellari and wrapped with a personal note.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Button to="/shop">Shop all gifts</Button>
            <a
              href="#gift-finder"
              onClick={(e) => {
                e.preventDefault()
                const el = document.getElementById('gift-finder')
                if (!el) return
                el.scrollIntoView({ behavior: 'smooth' })
                el.classList.remove('section-flash')
                void el.offsetWidth
                el.classList.add('section-flash')
              }}
              className="py-2 font-semibold text-blue underline decoration-pink/70 decoration-1 underline-offset-[6px] hover:text-charcoal"
            >
              Help me choose
            </a>
          </div>
          <label className="mt-12 block max-w-md border-t border-charcoal/15 pt-6">
            <span className="block text-[0.9375rem] font-medium text-charcoal/85">Who is the gift for? We’ll start the card for you.</span>
            <input
              value={note.to}
              onChange={(e) => setNote({ to: e.target.value })}
              maxLength={40}
              autoComplete="off"
              placeholder="Type a name"
              className="mt-3 w-full rounded-xl border border-charcoal/20 bg-white/80 px-4 py-3 text-charcoal placeholder:text-muted hover:border-charcoal/45 focus:border-blue focus:bg-white focus:outline-2 focus:outline-offset-0 focus:outline-blue"
            />
          </label>
        </div>

        <div className="relative min-h-[24rem] overflow-hidden sm:min-h-[32rem] lg:min-h-0">
          <Picture
            name="site/hero-luxury"
            widths={[640, 1024]}
            ratio={[1, 1]}
            priority
            sizes="(min-width: 1024px) 55vw, 100vw"
            alt="Royal blue velvet hamper box tied with a blush pink satin ribbon, filled with chocolates, roses and a scented candle"
            className="absolute inset-0 size-full"
          />
          <div aria-hidden="true" className="absolute bottom-5 left-5 w-44 bg-paper p-2 text-charcoal shadow-[0_16px_32px_-16px_rgb(22_29_63/0.55)] sm:bottom-8 sm:left-8 sm:w-60">
            <div className="border border-satin px-3 py-4 text-center sm:py-6">
              <p className="truncate font-hand text-2xl leading-tight sm:text-3xl">Dear {name || 'Amma'},</p>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="ribbon" />

      <nav aria-label="Shop by occasion" className="border-b border-line">
        <ul className="page flex gap-x-8 overflow-x-auto [scrollbar-width:none] lg:justify-between">
          {occasions.map(([to, label]) => (
            <li key={to} className="shrink-0">
              <Link to={to} className="inline-block py-5 font-medium decoration-pink decoration-1 underline-offset-[6px] hover:text-pink hover:underline">{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  )
}
