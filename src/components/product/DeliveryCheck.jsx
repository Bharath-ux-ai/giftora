import { useState } from 'react'
import { rules } from '../../lib/validation.js'
import Icon from '../ui/Icon.jsx'

/** Quick PIN check with the same rule as checkout. The server makes the final decision when ordering opens. */
export default function DeliveryCheck() {
  const [pin, setPin] = useState('')
  const [result, setResult] = useState(null)
  const submit = (e) => {
    e.preventDefault()
    setResult({ pin, error: rules.pin(pin) })
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="delivery-pin" className="mb-1.5 block font-medium">Check delivery to a PIN code</label>
      <div className="flex max-w-sm gap-3">
        <input
          id="delivery-pin"
          className="field"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="641001"
          value={pin}
          aria-describedby="delivery-result"
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, ''))
            setResult(null)
          }}
        />
        <button type="submit" className="link shrink-0 px-2">Check</button>
      </div>
      <p id="delivery-result" role="status" className="mt-2 min-h-6 text-[0.9375rem]">
        {result && (result.error
          ? <span className="text-danger">{result.error}</span>
          : <span className="inline-flex items-center gap-2 font-medium text-blue"><Icon name="check" size={18} />{result.pin} is in our delivery area</span>)}
      </p>
    </form>
  )
}
