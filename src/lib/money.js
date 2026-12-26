import { store } from '../config/store.js'

const formatter = new Intl.NumberFormat(store.locale, { style: 'currency', currency: store.currency, maximumFractionDigits: 0 })

export const formatMoney = (rupees) => formatter.format(rupees)
export const unitPrice = (variant) => variant.salePrice ?? variant.price
export const fromPrice = (product) => Math.min(...product.variants.map(unitPrice))
export const inStock = (product) => product.variants.some((v) => v.stock > 0)
