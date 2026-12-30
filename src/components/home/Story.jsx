import { Link } from 'react-router'
import { useScrollProgress } from '../../hooks/useScrollProgress.js'
import Picture from '../ui/Picture.jsx'
import Reveal from '../ui/Reveal.jsx'

export default function Story() {
  const ref = useScrollProgress(1, -0.8)
  return (
    <section aria-labelledby="story-title" className="on-dark bg-charcoal bg-[linear-gradient(135deg,#2A0E31_0%,#19061e_100%)] text-white">
      <div className="grid lg:grid-cols-2">
        <div ref={ref} className="overflow-hidden max-lg:aspect-4/3 lg:h-[40rem]">
          <Picture
            name="site/story"
            widths={[640, 1280]}
            ratio={[5, 6]}
            sizes="(min-width: 1024px) 50vw, 100vw"
            alt="Wrapped gifts with dried flowers and handwritten tags"
            className="drift size-full"
          />
        </div>
        <Reveal delay={80} className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:px-20">
          <h2 id="story-title" className="max-w-lg text-title">A good gift says you were paying attention</h2>
          <div className="mt-6 max-w-lg space-y-4 text-lg text-white/90">
            <p>The tea she always orders. The date nobody else remembers. The colour he pretends not to have a favourite of.</p>
            <p>We build each hamper around one clear idea, keep the packaging worth holding on to, and leave room for your own words.</p>
          </div>
          <Link to="/category/personalized" className="mt-8 self-start py-1 font-semibold underline decoration-satin decoration-1 underline-offset-[6px] hover:text-satin">
            See personalized gifts
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
