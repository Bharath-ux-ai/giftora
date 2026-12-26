import { Link } from 'react-router'
import Button from '../ui/Button.jsx'
import Picture from '../ui/Picture.jsx'
import Reveal from '../ui/Reveal.jsx'

const gifts = [
  ['/product/welcome-bag', 'New joiner welcome bag', 'Ready on the desk before they arrive. Order one, or a set of ten.'],
  ['/product/blue-ribbon', 'Blue ribbon client gift', 'Navy wrap and a silver bow, with dry fruit and coffee inside.'],
  ['/product/boardroom-pair', 'The Boardroom Pair', 'One marble box and one charcoal, to give together or to two people.'],
]

export default function Corporate() {
  return (
    <section aria-labelledby="corporate-title" className="page grid items-center gap-10 py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-24">
      <div>
        <Reveal kind="fade">
          <h2 id="corporate-title" className="text-title">Gifts for clients, new joiners and teams</h2>
          <p className="mt-4 max-w-lg text-lg text-muted">For the client who stayed, the person starting on Monday, and the team that got it finished.</p>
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
          <Button to="/category/corporate">See corporate gifts</Button>
          <Link to="/contact" className="link py-2">Ask about a larger order</Link>
        </div>
      </div>
      <Reveal kind="unwrap" className="max-lg:order-first">
        <Picture name="products/boardroom-pair-1" alt="A marble gift box and a charcoal gift box, both tied with rose gold ribbon" sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-4/3 w-full rounded-xl lg:aspect-4/5 lg:max-h-[42rem]" />
      </Reveal>
    </section>
  )
}
