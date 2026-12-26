const options = [
  { value: 'upi', label: 'UPI', detail: 'Pay with any UPI app' },
  { value: 'card', label: 'Debit or credit card', detail: 'Processed by Razorpay' },
  { value: 'netbanking', label: 'Net banking', detail: 'Processed by Razorpay' },
  { value: 'cod', label: 'Cash on delivery', detail: 'For selected PIN codes. A fee may apply.' },
]

export default function PaymentOptions({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-4 font-display text-heading">4. Payment method</legend>
      <div className="panel divide-y divide-line/70">
        {options.map((o) => (
          <label key={o.value} className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-white/50">
            <input type="radio" name="payment" value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1.5 size-4 accent-blue" />
            <span><span className="block font-medium">{o.label}</span><span className="text-[0.9375rem] text-muted">{o.detail}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
