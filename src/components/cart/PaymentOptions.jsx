import { formatMoney } from '../../lib/money.js'
import Notice from '../ui/Notice.jsx'

const onlineOptions = [
  { value: 'upi', label: 'UPI', detail: 'Pay with any UPI app' },
  { value: 'card', label: 'Debit or credit card', detail: 'Processed by Razorpay' },
  { value: 'netbanking', label: 'Net banking', detail: 'Processed by Razorpay' },
]

export default function PaymentOptions({
  value,
  onChange,
  codEnabled = true,
  codEligible = true,
  codFee = 0,
  codPrefixes = ['64'],
  onlineEnabled = false,
}) {
  const codDetail = !codEnabled
    ? 'Cash on delivery is currently turned off.'
    : !codEligible
      ? `Not available for this PIN code (available for ${codPrefixes.join(', ')}).`
      : codFee > 0
        ? `Pay cash on delivery (+${formatMoney(codFee)} fee).`
        : 'Pay cash when your hamper arrives.'

  const options = [
    {
      value: 'cod',
      label: 'Cash on delivery',
      detail: codDetail,
      disabled: !codEnabled || !codEligible,
      comingSoon: false,
    },
    ...onlineOptions.map((o) => ({
      ...o,
      detail: onlineEnabled ? o.detail : `${o.detail} · Coming soon`,
      disabled: false,
      comingSoon: !onlineEnabled,
    })),
  ]

  const selectedOnlineComingSoon = !onlineEnabled && value !== 'cod'

  return (
    <fieldset>
      <legend className="mb-4 font-display text-heading">4. Payment method</legend>
      <div className="panel divide-y divide-line/70">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex items-start gap-4 px-5 py-4 transition-colors ${o.disabled ? 'cursor-not-allowed opacity-55' : 'hover:bg-white/50'}`}
          >
            <input
              type="radio"
              name="payment"
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              className="mt-1.5 size-4 accent-blue"
            />
            <span className="flex-1">
              <span className="flex flex-wrap items-center gap-2 font-medium">
                <span>{o.label}</span>
                {o.comingSoon && (
                  <span className="pill px-2 py-0.5 text-xs font-medium text-muted">Coming soon</span>
                )}
              </span>
              <span className="block text-[0.9375rem] text-muted">{o.detail}</span>
            </span>
          </label>
        ))}
      </div>
      {selectedOnlineComingSoon && (
        <Notice title="Online payments coming soon" className="mt-4">
          UPI, cards, and net banking will be available soon. Select <strong>Cash on delivery</strong> to place your order now.
        </Notice>
      )}
    </fieldset>
  )
}
