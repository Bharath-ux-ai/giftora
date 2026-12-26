/**
 * Replace with genuine customer reviews, used with permission, and remove `sample: true`.
 * Leave the list empty to hide the section.
 */
export const testimonials = [
  { sample: true, name: 'Sample customer, birthday order', quote: 'A short review about how the hamper looked when it was opened will go here.' },
  { sample: true, name: 'Sample customer, anniversary order', quote: 'A second review, perhaps about the note card or the ribbon, will go here.' },
  { sample: true, name: 'Sample customer, corporate order', quote: 'A third review from a business that ordered for its team will go here.' },
]

/** Answers describe only what is built or decided. `pending` marks answers the owner still has to confirm. */
export const faqs = [
  { q: 'Where do you deliver?', a: 'We are setting up delivery in Coimbatore and across Tamil Nadu. At checkout, enter the PIN code to check whether the address is in our delivery area.' },
  { q: 'How long does delivery take?', a: 'Delivery times and charges are being finalised and will be listed here before orders open.', pending: true },
  { q: 'Can I add a gift note?', a: 'Yes. Write it on the home page or in your cart, and see how the card will read before you order.' },
  { q: 'How can I pay?', a: 'The store will accept UPI, debit and credit cards, net banking and, for eligible PIN codes, cash on delivery. Payments open at launch.', pending: true },
  { q: 'Can I change what is inside a hamper?', a: 'Some hampers have options, such as size or scent, on the product page. For anything else, contact us before ordering.' },
  { q: 'Are the chocolates vegetarian? What about allergens?', a: 'Ingredient, allergen and vegetarian information will be shown on each food product before launch. If you have an allergy, do not order until you have checked it.', pending: true },
  { q: 'Can I return a gift?', a: 'See the shipping and returns policy. Food, flowers and personalized items are usually treated differently from other gifts.' },
]

/** The three things a customer does, in order. Each one describes a feature that exists on the site. */
export const steps = [
  { title: 'Choose the hamper', text: 'Browse by occasion or category, or tell the gift finder your budget and pick from what fits.' },
  { title: 'Write the note', text: 'Add a name and up to 220 characters. The card shows on screen just as it will read.' },
  { title: 'Check the PIN code', text: 'Every product page tells you whether the address is inside our Tamil Nadu delivery area.' },
]

/** Gift ideas on the home page. `slug` must match a product; an idea is skipped if its product is not found. */
export const giftIdeas = [
  { slug: 'rosemary-ritual', title: 'For Amma, who says she needs nothing', text: 'She will not book an evening off for herself. A candle, rolled towels and a long bath make the case for her.' },
  { slug: 'rose-garden', title: 'For ten years together, or one', text: 'Three boxes, one inside the next. Opening it takes a while, and that is the point.' },
  { slug: 'tea-for-one', title: 'For a friend having a hard week', text: 'A mug, a notebook and good chocolate. It asks nothing of them, not even a reply.' },
  { slug: 'home-fragrance', title: 'For the couple with new keys', text: 'They already have three dinner sets. One scent through every room is what makes it feel like theirs.' },
]
