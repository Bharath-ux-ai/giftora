import PolicyPage from '../components/layout/PolicyPage.jsx'
import { policies } from '../data/policies.js'

export default function Privacy() {
  return <PolicyPage policy={policies.privacy} />
}
