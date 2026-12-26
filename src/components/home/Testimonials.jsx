import { testimonials } from '../../data/content.js'
import Reveal from '../ui/Reveal.jsx'

/** Shows genuine reviews only. Entries marked `sample` in content.js stay hidden, so the section appears once real ones are added. */
export default function Testimonials() {
  const reviews = testimonials.filter((t) => !t.sample)
  if (!reviews.length) return null
  return (
    <section aria-labelledby="words-title" className="page py-16 lg:py-20">
      <Reveal as="h2" kind="fade" id="words-title" className="text-title">What customers say</Reveal>
      <ul className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-3">
        {reviews.map((t, i) => (
          <Reveal as="li" key={t.quote} delay={i * 75} className="border-t border-line pt-6">
            <blockquote className="font-display text-xl leading-relaxed">“{t.quote}”</blockquote>
            <p className="mt-4 text-muted">{t.name}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}
