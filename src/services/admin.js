/** Picks the database when Supabase is connected, otherwise the in-browser demo. Both offer the same functions. */
import { isSupabaseConfigured } from '../lib/supabase.js'

const impl = () => (isSupabaseConfigured ? import('./adminRemote.js') : import('./adminDemo.js'))
const call = (name) => async (...args) => (await impl())[name](...args)

export const orderSummary = call('orderSummary')
export const listOrders = call('listOrders')
export const getOrder = call('getOrder')
export const updateOrder = call('updateOrder')
export const listProducts = call('listProducts')
export const getProduct = call('getProduct')
export const saveProduct = call('saveProduct')
export const deleteProduct = call('deleteProduct')
export const setProductActive = call('setProductActive')
export const adjustStock = call('adjustStock')
export const saveContact = call('saveContact')
export const saveDeliverySettings = call('saveDeliverySettings')
export const savePromoOffer = call('savePromoOffer')
export const cleanupOldRecords = call('cleanupOldRecords')
