import { testimonials } from '../../data/content.js'

/** Shows genuine reviews only. Entries marked `sample` in content.js stay hidden, so the section appears once real ones are added. */
export default function Testimonials() {
  const reviews = testimonials.filter((t) => !t.sample)
  if (!reviews.length) return null
  return (
    <section aria-labelledby="words-title" className="page py-16 lg:py-20">
      <h2 id="words-title" className="text-title">What customers say</h2>
      <ul className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-3">
        {reviews.map((t) => (
          <li key={t.quote} className="border-t border-line pt-6">
            <blockquote className="font-display text-xl leading-relaxed">“{t.quote}”</blockquote>
            <p className="mt-4 text-muted">{t.name}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
