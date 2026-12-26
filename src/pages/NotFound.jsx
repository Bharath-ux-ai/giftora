import Button from '../components/ui/Button.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'
import { useSeo } from '../hooks/useSeo.js'

export default function NotFound() {
  useSeo({ title: 'Page not found', noindex: true })
  return (
    <StateMessage as="h1" title="This page is not here" action={<Button to="/shop">Shop all gifts</Button>}>
      The link may be old, or the gift may no longer be available.
    </StateMessage>
  )
}
