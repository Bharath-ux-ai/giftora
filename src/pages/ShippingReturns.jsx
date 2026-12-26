import PolicyPage from '../components/layout/PolicyPage.jsx'
import { policies } from '../data/policies.js'

export default function ShippingReturns() {
  return <PolicyPage policy={policies.shipping} />
}
