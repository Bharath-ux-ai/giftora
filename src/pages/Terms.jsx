import PolicyPage from '../components/layout/PolicyPage.jsx'
import { policies } from '../data/policies.js'

export default function Terms() {
  return <PolicyPage policy={policies.terms} />
}
