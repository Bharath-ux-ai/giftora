import { useParams } from 'react-router'
import Catalog from '../components/catalog/Catalog.jsx'
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { categories } from '../data/categories.js'
import { useSeo } from '../hooks/useSeo.js'
import NotFound from './NotFound.jsx'

function CategoryPage({ category }) {
  useSeo({ title: category.name, description: `${category.intro} For customers in Bellari, Karnataka and Tamil Nadu.` })
  return (
    <>
      <PageHeader title={category.name} above={<Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Shop all', to: '/shop' }, { label: category.name }]} />}>
        {category.intro}
      </PageHeader>
      <Catalog key={category.slug} category={category.slug} />
    </>
  )
}

export default function Category() {
  const { slug } = useParams()
  const category = categories.find((c) => c.slug === slug)
  return category ? <CategoryPage category={category} /> : <NotFound />
}
