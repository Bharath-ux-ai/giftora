import { Link } from 'react-router'
import { categories } from '../../data/categories.js'
import Picture from '../ui/Picture.jsx'
import Reveal from '../ui/Reveal.jsx'

export default function CategoryIndex() {
  return (
    <section aria-labelledby="categories-title" className="page pt-16 pb-12 lg:pt-24 lg:pb-16">
      <Reveal as="h2" kind="fade" id="categories-title" className="mb-8 text-title lg:mb-10">Shop by category</Reveal>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 xl:grid-cols-6 xl:gap-x-5">
        {categories.map((c, i) => (
          <Reveal as="li" kind="unwrap" key={c.slug} delay={(i % 6) * 80}>
            <Link to={`/category/${c.slug}`} className="group block">
              <span className="block overflow-hidden rounded-xl">
                <Picture name={`site/${c.image}`} alt={c.alt} widths={[640]} ratio={[5, 6]} eager sizes="(min-width: 1280px) 15vw, (min-width: 640px) 30vw, 45vw" className="aspect-3/4 w-full transition-transform duration-500 group-hover:scale-[1.03]" />
              </span>
              <span className="mt-4 block font-display text-lg leading-snug decoration-pink decoration-1 underline-offset-4 group-hover:underline">{c.name}</span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}
