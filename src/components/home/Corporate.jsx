import { Link } from 'react-router'
import Button from '../ui/Button.jsx'
import Picture from '../ui/Picture.jsx'
import Reveal from '../ui/Reveal.jsx'

const gifts = [
  ['/product/exquisite-gift-box', 'Exquisite Gift Box', 'Rigid luxury gift presentation box with blush ribbon detail for client & festive gifting.'],
  ['/product/pichwai-tray-tin-combo', 'Pichwai Tray & Tin Combo', 'Traditional lotus motif decorative tray paired with matching airtight tins for return gifts.'],
  ['/product/premium-fridge-magnets', 'Premium Fridge Magnets', 'Artistic ceramic and acrylic keepsake magnets — custom event stalls also available.'],
]

export default function Corporate() {
  return (
    <section aria-labelledby="corporate-title" className="page grid items-center gap-10 py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-24">
      <div>
        <Reveal kind="fade">
          <h2 id="corporate-title" className="text-title">Favours, return gifts and bulk hampers</h2>
          <p className="mt-4 max-w-lg text-lg text-muted">For weddings, festive hosting, milestone celebrations and teams across Karnataka and Tamil Nadu.</p>
        </Reveal>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {gifts.map(([to, name, text], i) => (
            <Reveal as="li" key={to} delay={i * 90}>
              <Link to={to} className="group block py-5">
                <span className="font-display text-xl decoration-pink decoration-1 underline-offset-4 group-hover:underline">{name}</span>
                <span className="mt-1 block text-muted">{text}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button to="/category/gift-hampers">See gift hampers</Button>
          <Link to="/contact" className="link py-2">Ask about a bulk MOQ quote</Link>
        </div>
      </div>
      <Reveal kind="unwrap" className="max-lg:order-first">
        <Picture name="products/pichwai-tray-tin-combo-1" alt="Ornate Pichwai painted tray with matching round gift tins" sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-4/3 w-full rounded-xl lg:aspect-4/5 lg:max-h-[42rem]" />
      </Reveal>
    </section>
  )
}
