/** Options for the gift finder. `value` matches the `occasions` list on each product. */
export const occasions = [
  { value: 'wedding', label: 'a wedding or return gift' },
  { value: 'birthday', label: 'a birthday' },
  { value: 'housewarming', label: 'a housewarming' },
  { value: 'anniversary', label: 'an anniversary' },
  { value: 'thank-you', label: 'a thank you' },
  { value: 'work', label: 'someone at work' },
]

export const budgets = [
  { value: '100', label: 'under ₹100' },
  { value: '200', label: 'under ₹200' },
  { value: '500', label: 'under ₹500' },
  { value: '', label: 'any budget' },
]

export const occasionLabel = (value) => occasions.find((o) => o.value === value)?.label
