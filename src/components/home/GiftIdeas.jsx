import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { giftIdeas } from '../../data/content.js'
import { useAsync } from '../../hooks/useAsync.js'
import { getProduct } from '../../services/catalog.js'
import Picture from '../ui/Picture.jsx'
import Reveal from '../ui/Reveal.jsx'

const loadIdeas = async () => {
  const products = await Promise.all(giftIdeas.map((idea) => getProduct(idea.slug)))
  return giftIdeas.map((idea, i) => ({ ...idea, product: products[i] })).filter((idea) => idea.product)
}

/** On wide screens the photo stays put and is uncovered by the next one as each idea reaches the middle of the screen. */
function Showcase({ ideas }) {
  const [active, setActive] = useState(0)
  const list = useRef(null)
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find((e) => e.isIntersecting)
      if (entry) setActive(Number(entry.target.dataset.index))
    }, { rootMargin: '-50% 0px -50% 0px' })
    for (const item of list.current.children) observer.observe(item)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="grid lg:grid-cols-2 lg:gap-20">
      <div aria-hidden="true" className="max-lg:hidden">
        <div className="sticky top-28 h-[calc(100vh-9rem)] max-h-[44rem] overflow-hidden rounded-xl">
          {ideas.map(({ slug, product }, i) => (
            i <= active + 1 ? (
              <Picture key={slug} name={product.images[0]?.name} alt={product.images[0]?.alt || product.name} sizes="45vw" placeholder={false} className={`idea-photo absolute inset-0 size-full ${i <= active ? '' : 'idea-waiting'}`} />
            ) : null
          ))}
        </div>
      </div>
      <ul ref={list} className="max-lg:space-y-14">
        {ideas.map(({ slug, title, text, product }, i) => (
          <li key={slug} data-index={i} className="flex flex-col justify-center lg:min-h-[68vh]">
            <Picture name={product.images[0]?.name} alt={product.images[0]?.alt || product.name} sizes="100vw" className="mb-6 aspect-4/3 w-full rounded-xl lg:hidden" />
            <h3 className={`max-w-md text-title transition-colors duration-500 ${i === active ? '' : 'lg:text-muted'}`}>{title}</h3>
            <p className="mt-4 max-w-md text-lg text-muted">{text}</p>
            <Link to={`/product/${slug}`} className="link mt-6 self-start">See the {product.name.replace(/^The /, '')}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function GiftIdeas() {
  const { status, data } = useAsync(loadIdeas, 'gift-ideas')
  if (status === 'error' || (status === 'ready' && data.length === 0)) return null
  return (
    <section aria-labelledby="ideas-title" className="border-t border-line py-16 lg:py-24">
      <div className="page">
        <Reveal as="h2" kind="fade" id="ideas-title" className="mb-10 text-title lg:mb-12">Start with who it is for</Reveal>
        {data ? <Showcase ideas={data} /> : <div aria-hidden="true" className="h-[70vh]" />}
      </div>
    </section>
  )
}
