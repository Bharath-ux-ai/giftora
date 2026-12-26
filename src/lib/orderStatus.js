/** The order an order moves through. Cancelling is possible until it leaves the shop. */
export const statuses = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']
const flow = statuses.slice(0, 5)

export const statusLabel = {
  pending: 'New', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
}
export const nextAction = { pending: 'Confirm order', confirmed: 'Mark as packed', packed: 'Mark as shipped', shipped: 'Mark as delivered' }
export const paymentLabel = { unpaid: 'Not paid', pending: 'Payment pending', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded' }
export const methodLabel = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', cod: 'Cash on delivery' }

export const nextStatus = (status) => (flow.includes(status) ? flow[flow.indexOf(status) + 1] ?? null : null)
export const previousStatus = (status) => (flow.includes(status) ? flow[flow.indexOf(status) - 1] ?? null : null)
export const canCancel = (status) => ['pending', 'confirmed', 'packed'].includes(status)
export const canMove = (from, to) => to === nextStatus(from) || to === previousStatus(from) || (to === 'cancelled' && canCancel(from))
