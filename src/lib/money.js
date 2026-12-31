import { store } from '../config/store.js'

const formatter = new Intl.NumberFormat(store.locale, { style: 'currency', currency: store.currency, maximumFractionDigits: 0 })

export const formatMoney = (rupees) => formatter.format(rupees)
export const unitPrice = (variant) => variant?.salePrice ?? variant?.price ?? 0
export const hasPrice = (variant) => variant != null && unitPrice(variant) > 0
export const hasProductPrice = (product) => (product?.variants ?? []).some(hasPrice)
export const fromPrice = (product) => {
  const priced = (product?.variants ?? []).filter(hasPrice).map(unitPrice)
  return priced.length ? Math.min(...priced) : 0
}
export const inStock = (product) => product.variants.some((v) => v.stock > 0)
