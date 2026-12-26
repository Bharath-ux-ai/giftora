import Button from './Button.jsx'
import StateMessage from './StateMessage.jsx'

export default function LoadError({ onRetry }) {
  return (
    <StateMessage role="alert" title="The gifts did not load" action={<Button onClick={onRetry}>Try again</Button>}>
      Check your internet connection, then try again.
    </StateMessage>
  )
}
