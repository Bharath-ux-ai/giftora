import { steps } from '../../data/content.js'
import { useScrollProgress } from '../../hooks/useScrollProgress.js'
import Reveal from '../ui/Reveal.jsx'

/** A ribbon runs from step to step as the page scrolls: across on wide screens, down on phones. */
export default function HowItWorks() {
  const ref = useScrollProgress(0.8, 0.3)
  return (
    <section aria-labelledby="how-title" className="border-t border-line py-16 lg:py-24">
      <div className="page">
        <Reveal as="h2" kind="fade" id="how-title" className="text-title">Three steps to a finished gift</Reveal>
        <div ref={ref} className="relative mt-10 lg:mt-14">
          <div aria-hidden="true" className="step-ribbon" />
          <ol className="grid gap-10 lg:grid-cols-3 lg:gap-14">
            {steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 75} className="relative pl-20 lg:pl-0" style={{ '--at': i * 0.35 }}>
                <span aria-hidden="true" className="step-mark max-lg:absolute max-lg:top-0 max-lg:left-0">{i + 1}</span>
                <h3 className="text-heading lg:mt-7">{step.title}</h3>
                <p className="mt-2 max-w-sm text-muted">{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
