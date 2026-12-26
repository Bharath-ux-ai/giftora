import { useSeo } from '../../hooks/useSeo.js'
import Notice from '../ui/Notice.jsx'
import PageHeader from '../ui/PageHeader.jsx'

const Block = ({ block }) => (Array.isArray(block) ? <ul>{block.map((item) => <li key={item}>{item}</li>)}</ul> : <p>{block}</p>)

export default function PolicyPage({ policy }) {
  useSeo({ title: policy.title, description: policy.description })
  return (
    <div className="pb-24">
      <PageHeader title={policy.title} />
      <div className="page mx-auto max-w-4xl pt-10 prose-page">
        <Notice title="Draft">This policy is not final. Items in [brackets] still need to be filled in and reviewed.</Notice>
        {policy.sections.map(([heading, blocks]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {blocks.map((block) => <Block key={String(block)} block={block} />)}
          </section>
        ))}
      </div>
    </div>
  )
}
