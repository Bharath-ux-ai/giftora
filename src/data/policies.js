/**
 * DRAFT policies. They are a starting structure, not legal advice.
 * Fill in every [bracketed] item and have them reviewed before launch.
 */
export const policies = {
  privacy: {
    title: 'Privacy policy',
    description: 'How we collect, use and protect your personal information.',
    sections: [
      ['Who we are', ['This store is operated by [registered business name], [registered address].']],
      ['What we collect', ['When ordering opens, we will collect what we need to deliver a gift:', ['Your name, mobile number and email address', 'The recipient’s name and delivery address', 'Your gift message and delivery instructions', 'Your order history and payment status']]],
      ['Payments', ['Online payments will be processed by Razorpay. Card numbers, UPI PINs and bank passwords go to the payment provider and are never stored by us.']],
      ['Information kept on your device', ['Your cart, gift note and wishlist are saved in your browser so they are there when you return. Clearing your browser data removes them.']],
      ['Who we share it with', ['We share only what is needed with the delivery partner, the payment provider and our hosting providers. [List the providers used.] We do not sell personal information.']],
      ['How long we keep it', ['[State how long order and account records are kept, including any period required by tax law.]']],
      ['Your choices', ['You can ask to see, correct or delete your personal information by writing to [grievance officer name and email].']],
    ],
  },
  terms: {
    title: 'Terms and conditions',
    description: 'The terms that apply when you use this store and place an order.',
    sections: [
      ['Using this store', ['By placing an order you confirm that the details you give are accurate and that you may use the chosen payment method.']],
      ['Products', ['Hampers are assembled by hand, so small differences from the photos are possible. If an item has to be substituted, [state how substitutions are handled and agreed].']],
      ['Prices', ['Prices are in Indian rupees. [State whether prices include GST.] The total, including any delivery or cash on delivery fee, is shown before you confirm an order.']],
      ['Orders and payment', ['An online order is confirmed only after the payment is verified. A cash on delivery order is recorded as unpaid until it is delivered and the money is collected.']],
      ['Cancellations', ['[State until when an order can be cancelled and how to ask.] Personalized items cannot normally be cancelled once work on them has begun.']],
      ['Governing law', ['These terms are governed by the laws of India. [Confirm the courts with jurisdiction.]']],
    ],
  },
  shipping: {
    title: 'Shipping and returns policy',
    description: 'Where we deliver, and what to do if something is wrong with your gift.',
    sections: [
      ['Where we deliver', ['We are preparing to deliver in Coimbatore and across Tamil Nadu. The checkout checks the PIN code before you pay.']],
      ['Delivery times and charges', ['[Add delivery times by area, charges and any free delivery threshold.] We will not list a delivery time until we can keep it.']],
      ['Cash on delivery', ['Cash on delivery will be available for selected PIN codes. Any extra fee is shown before you confirm.']],
      ['Damaged or incorrect items', ['Contact us within [number] hours of delivery with your order number and photos of the gift and its packaging. We will then arrange [replacement or refund].']],
      ['Items that cannot be returned', ['The following cannot normally be returned unless they arrive damaged or incorrect:', ['Food, chocolates and flowers', 'Personalized gifts', 'Opened candles, bath and skin care products']]],
      ['Refunds', ['Approved refunds go back to the original payment method. [State the time refunds take.]']],
    ],
  },
}
