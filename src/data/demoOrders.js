/** Invented orders for the admin demo. Never shown once Supabase is connected. */
const rows = [
  ['WB-1008', 0.1, 'pending', 'upi', 'paid', 'Bellari', 'Karnataka', '583101', [['pichwai-oval-tray-with-2-jars-set', 0, 1]], 'Happy birthday, Amma.'],
  ['WB-1007', 0.4, 'pending', 'cod', 'unpaid', 'Ballari', 'Karnataka', '583102', [['two-jar-mdf-box', 0, 1], ['potli-bags', 0, 2]], ''],
  ['WB-1006', 1.2, 'confirmed', 'card', 'paid', 'Bengaluru', 'Karnataka', '560001', [['pichwai-art-wooden-tray', 0, 1]], 'Warmest wishes for your new home.'],
  ['WB-1005', 2.1, 'packed', 'upi', 'paid', 'Bellari', 'Karnataka', '583104', [['two-jar-gift-hamper', 0, 1]], 'Welcome to the team.'],
  ['WB-1004', 4.5, 'shipped', 'netbanking', 'paid', 'Mysuru', 'Karnataka', '570001', [['designed-tin', 0, 2]], 'For the festive table.'],
  ['WB-1003', 8.3, 'delivered', 'cod', 'paid', 'Hubballi', 'Karnataka', '580001', [['hamper-boxes', 0, 2]], ''],
  ['WB-1002', 13.6, 'cancelled', 'upi', 'refunded', 'Coimbatore', 'Tamil Nadu', '641004', [['bangle-box', 0, 2]], ''],
  ['WB-1001', 19.2, 'delivered', 'card', 'paid', 'Bellari', 'Karnataka', '583101', [['exquisite-gift-box', 0, 2]], 'Thank you for celebrating with us.'],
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
