import { Link } from 'react-router'
import FaqList from '../components/ui/FaqList.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { faqs } from '../data/content.js'
import { useSeo } from '../hooks/useSeo.js'

export default function Faq() {
  useSeo({ title: 'FAQ', description: 'Answers about delivery in Karnataka & Tamil Nadu, gift notes, payment and returns.' })
  return (
    <div className="pb-24">
      <PageHeader title="Questions, answered" />
      <div className="page mx-auto max-w-4xl pt-10">
        <FaqList items={faqs} />
        <p className="mt-10">Something else? <Link to="/contact" className="link">Contact us</Link></p>
      </div>
    </div>
  )
}
