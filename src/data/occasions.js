/** Options for the gift finder. `value` matches the `occasions` list on each product. */
export const occasions = [
  { value: 'birthday', label: 'a birthday' },
  { value: 'anniversary', label: 'an anniversary' },
  { value: 'wedding', label: 'a wedding' },
  { value: 'housewarming', label: 'a housewarming' },
  { value: 'thank-you', label: 'a thank you' },
  { value: 'get-well', label: 'a get well soon' },
  { value: 'work', label: 'someone at work' },
]

export const budgets = [
  { value: '1500', label: 'under ₹1,500' },
  { value: '2500', label: 'under ₹2,500' },
  { value: '4000', label: 'under ₹4,000' },
  { value: '', label: 'any budget' },
]

export const occasionLabel = (value) => occasions.find((o) => o.value === value)?.label
