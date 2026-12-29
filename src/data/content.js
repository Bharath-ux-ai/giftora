/**
 * Replace with genuine customer reviews, used with permission, and remove `sample: true`.
 * Leave the list empty to hide the section.
 */
export const testimonials = [
  { sample: true, name: 'Sample customer, birthday order', quote: 'A short review about how the hamper looked when it was opened will go here.' },
  { sample: true, name: 'Sample customer, anniversary order', quote: 'A second review, perhaps about the note card or the ribbon, will go here.' },
  { sample: true, name: 'Sample customer, corporate order', quote: 'A third review from a business that ordered for its team will go here.' },
]

/** Customer FAQ answers matching live delivery, personalization and payment behaviour. */
export const faqs = [
  { q: 'Where do you deliver?', a: 'We ship from Bellari across Karnataka and Tamil Nadu (PIN codes starting with 56–64). Enter your PIN code on any product page or at checkout to confirm delivery availability.' },
  { q: 'How long does delivery take?', a: 'Orders within Bellari typically arrive in 1–2 working days, and other Karnataka & Tamil Nadu destinations in 2–5 working days after confirmation. Delivery fees are shown at checkout before you order.' },
  { q: 'Can I add a gift note or personalize a hamper?', a: 'Yes. Add your handwritten message card on the home page, cart or checkout, and enter custom names or initials directly on personalized products before adding them to your cart.' },
  { q: 'How can I pay?', a: 'Cash on Delivery is available right now for eligible PIN codes. UPI, debit/credit cards and net banking via Razorpay are coming soon.' },
  { q: 'Can I change what is inside a hamper?', a: 'Several hampers offer size or scent options on the product page. For bespoke corporate or bulk requests, reach us on WhatsApp or the Contact page before ordering.' },
  { q: 'Are the chocolates vegetarian? What about allergens?', a: 'Our chocolate hampers feature vegetarian chocolates and confections prepared in facilities that may handle nuts and dairy. Reach us on WhatsApp at +91 93453 64017 for full ingredient details on any box.' },
  { q: 'Can I return a gift?', a: 'See our shipping and returns policy. Food, fresh flowers and personalized items cannot normally be returned unless they arrive damaged or incorrect.' },
]

/** The three things a customer does, in order. */
export const steps = [
  { title: 'Choose the hamper', text: 'Browse by occasion or category, or tell the gift finder your budget and pick from what fits.' },
  { title: 'Write the note', text: 'Add a name and up to 220 characters. The card shows on screen just as it will read.' },
  { title: 'Check the PIN code', text: 'Every product page tells you whether the address is inside our Karnataka & Tamil Nadu delivery area.' },
]

/** Gift ideas on the home page. `slug` must match a product; an idea is skipped if its product is not found. */
export const giftIdeas = [
  { slug: 'rosemary-ritual', title: 'For Amma, who says she needs nothing', text: 'She will not book an evening off for herself. A candle, rolled towels and a long bath make the case for her.' },
  { slug: 'rose-garden', title: 'For ten years together, or one', text: 'Three boxes, one inside the next. Opening it takes a while, and that is the point.' },
  { slug: 'tea-for-one', title: 'For a friend having a hard week', text: 'A mug, a notebook and good chocolate. It asks nothing of them, not even a reply.' },
  { slug: 'home-fragrance', title: 'For the couple with new keys', text: 'They already have three dinner sets. One scent through every room is what makes it feel like theirs.' },
]
