import Button from '../components/ui/Button.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'

/** Shown when a page crashes or its code cannot be downloaded. */
export default function RouteError() {
  return (
    <StateMessage as="h1" role="alert" title="This page did not load" action={<Button onClick={() => window.location.reload()}>Reload the page</Button>}>
      Check your internet connection, then reload. Your cart is saved.
    </StateMessage>
  )
}
