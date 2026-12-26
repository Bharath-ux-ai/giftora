import { useSearchParams } from 'react-router'
import Catalog from '../components/catalog/Catalog.jsx'
import SearchForm from '../components/layout/SearchForm.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { useSeo } from '../hooks/useSeo.js'

export default function Search() {
  const q = useSearchParams()[0].get('q')?.trim() ?? ''
  useSeo({ title: q ? `Search: ${q}` : 'Search', noindex: true })
  return (
    <>
      <PageHeader title={q ? `Results for “${q}”` : 'Search gifts'}>
        <SearchForm defaultValue={q} className="mt-4 max-w-xl text-charcoal" />
      </PageHeader>
      {q && <Catalog key={q} />}
    </>
  )
}
