import { Link } from 'react-router'
import { faqs } from '../../data/content.js'
import FaqList from '../ui/FaqList.jsx'
import Reveal from '../ui/Reveal.jsx'

/** Only answers the owner has confirmed. The rest stay on the FAQ page. */
const confirmed = faqs.filter((f) => !f.pending).slice(0, 4)

export default function HomeFaq() {
  return (
    <section aria-labelledby="faq-title" className="border-t border-line">
      <div className="page grid gap-8 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-24">
        <Reveal kind="fade">
          <h2 id="faq-title" className="text-title">Before you order</h2>
          <Link to="/faq" className="link mt-4 inline-block">Read all questions</Link>
        </Reveal>
        <Reveal delay={80}><FaqList items={confirmed} /></Reveal>
      </div>
    </section>
  )
}
