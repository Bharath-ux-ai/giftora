import ProductGrid from '../components/product/ProductGrid.jsx'
import Button from '../components/ui/Button.jsx'
import LoadError from '../components/ui/LoadError.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'
import { useWishlist } from '../context/WishlistContext.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { useSeo } from '../hooks/useSeo.js'
import { getProductsByIds, peekProductsByIds } from '../services/catalog.js'

export default function Wishlist() {
  useSeo({ title: 'Wishlist', noindex: true })
  const { ids } = useWishlist()
  const { status, data, retry } = useAsync(() => getProductsByIds(ids), ids.join(), peekProductsByIds(ids))
  const saved = data?.filter((p) => ids.includes(p.id)) ?? []
  return (
    <>
      <PageHeader title="Wishlist">Saved on this device, and synced to your account when signed in.</PageHeader>
      <div className="page pt-10 pb-24">
        {status === 'error' && <LoadError onRetry={retry} />}
        {status === 'loading' && <ProductGrid loading count={4} />}
        {status === 'ready' && (saved.length > 0 ? (
          <ProductGrid products={saved} headingLevel="h2" />
        ) : (
          <StateMessage title="Nothing saved yet" action={<Button to="/shop">Shop all gifts</Button>}>Tap the heart on any gift to keep it here while you decide.</StateMessage>
        ))}
      </div>
    </>
  )
}
