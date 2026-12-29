/** Invented orders for the admin demo. Never shown once Supabase is connected. */
const rows = [
  ['GF-1008', 0.1, 'pending', 'upi', 'paid', 'Bellari', 'Karnataka', '583101', [['bloom-box', 0, 1]], 'Happy birthday, Amma. Save me a flower.'],
  ['GF-1007', 0.4, 'pending', 'cod', 'unpaid', 'Ballari', 'Karnataka', '583102', [['chocolatier-selection', 1, 1], ['tea-for-one', 0, 1]], ''],
  ['GF-1006', 1.2, 'confirmed', 'card', 'paid', 'Bengaluru', 'Karnataka', '560001', [['rose-garden', 0, 1]], 'Ten years. Still my favourite person.'],
  ['GF-1005', 2.1, 'packed', 'upi', 'paid', 'Bellari', 'Karnataka', '583104', [['welcome-bag', 1, 1]], 'Welcome to the team.'],
  ['GF-1004', 4.5, 'shipped', 'netbanking', 'paid', 'Mysuru', 'Karnataka', '570001', [['home-fragrance', 1, 1]], 'For the new house.'],
  ['GF-1003', 8.3, 'delivered', 'cod', 'paid', 'Hubballi', 'Karnataka', '580001', [['midnight-truffles', 0, 2]], ''],
  ['GF-1002', 13.6, 'cancelled', 'upi', 'refunded', 'Coimbatore', 'Tamil Nadu', '641004', [['confetti-box', 0, 1]], ''],
  ['GF-1001', 19.2, 'delivered', 'card', 'paid', 'Bellari', 'Karnataka', '583101', [['blue-ribbon', 0, 3]], 'Thank you for a good year of work together.'],
]

export function buildDemoOrders(products, now = Date.now()) {
  return rows.map(([orderNumber, daysAgo, status, paymentMethod, paymentStatus, city, state, pinCode, lines, message], n) => {
    const items = lines.map(([slug, option, quantity], i) => {
      const product = products.find((p) => p.slug === slug)
      const variant = product.variants[option]
      const unitPrice = variant.salePrice ?? variant.price
      return { id: `${orderNumber}-${i}`, productName: product.name, variantName: variant.name, sku: variant.sku, unitPrice, quantity, lineTotal: unitPrice * quantity }
    })
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
    const customer = `Sample customer ${rows.length - n}`
    return {
      id: orderNumber, orderNumber, status, paymentMethod, paymentStatus, items,
      customerName: customer, customerPhone: `900000000${rows.length - n}`, customerEmail: `customer${rows.length - n}@example.com`,
      address: { recipientName: customer, phone: `900000000${rows.length - n}`, line1: 'Sample house, Sample street', line2: '', city, state, pinCode },
      note: message ? { to: 'Sample recipient', from: customer, message } : null,
      instructions: '', couponCode: null, subtotal, discount: 0, deliveryFee: 0, codFee: 0, total: subtotal,
      trackingCarrier: status === 'shipped' ? 'Sample courier' : '', trackingNumber: status === 'shipped' ? 'DEMO123456' : '', trackingUrl: '',
      createdAt: new Date(now - daysAgo * 86400000).toISOString(),
    }
  })
}
