import Catalog from '../components/catalog/Catalog.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { useSeo } from '../hooks/useSeo.js'

export default function Shop() {
  useSeo({ title: 'Shop all gift hampers', description: 'Browse birthday, anniversary, chocolate, self-care, corporate and personalized gift hampers curated in Bellari for Karnataka & Tamil Nadu.' })
  return (
    <>
      <PageHeader title="Shop all">Thoughtful hampers curated with love in Bellari for every occasion across Karnataka and Tamil Nadu.</PageHeader>
      <Catalog />
    </>
  )
}
