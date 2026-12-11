import { auth } from './firebase'
import { apiEndpoint } from './apiConfig'

const SOKO_API_URL = apiEndpoint(import.meta.env.VITE_SOKO_API_URL, 'soko.php')

async function request({ query = '', body = null } = {}) {
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw new Error('Sign in to use Chuka Soko.')
  const multipart = body instanceof FormData
  const response = await fetch(`${SOKO_API_URL}${query}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: multipart ? body : JSON.stringify(body) } : {}),
  })
  let result
  try { result = await response.json() } catch { throw new Error('The Soko service returned an invalid response.') }
  if (!response.ok) throw new Error(result.error || 'Chuka Soko could not complete that request.')
  return result
}

export const sokoApi = {
  feed: (query = '', category = '') => request({ query: `?limit=50${query ? `&q=${encodeURIComponent(query)}` : ''}${category ? `&category=${encodeURIComponent(category)}` : ''}` }),
  mine: () => request({ query: '?mine=1' }),
  myOrders: () => request({ query: '?my_orders=1' }),
  store: (uid) => request({ query: `?shop=${encodeURIComponent(uid)}` }),
  order: (body) => request({ body: { action: 'create_order', ...body } }),
  confirmOrder: (id, payment_method) => request({ body: { action: 'confirm_order', order_id: id, payment_method } }),
  updateHotelOrder: (id, status, confirmed_time = '') => request({ body: { action: 'hotel_order_update', order_id: id, status, confirmed_time } }),
  cancelOrder: (id) => request({ body: { action: 'cancel_order', order_id: id } }),
  markSoldOut: (id) => request({ body: { action: 'mark_sold_out', product_id: id } }),
  deleteProduct: (id) => request({ body: { action: 'delete_product', product_id: id } }),
  setStock: (id, quantity) => request({ body: { action: 'set_stock', product_id: id, quantity } }),
  recordSale: (body) => request({ body: { action: 'record_direct_sale', ...body } }),
  registerBusiness: (body, logo) => {
    const form = new FormData()
    form.set('action', 'register_business')
    form.set('seller', JSON.stringify(body))
    if (logo) form.set('logo', logo)
    return request({ body: form })
  },
  updateSeller: (body, logo) => {
    const form = new FormData()
    form.set('action', 'update_seller')
    form.set('seller', JSON.stringify(body))
    if (logo) form.set('logo', logo)
    return request({ body: form })
  },
  createOneTimeListing: (body, image) => {
    const form = new FormData()
    form.set('action', 'create_one_time_listing')
    form.set('seller', JSON.stringify(body.seller))
    form.set('product', JSON.stringify(body.product))
    if (image) form.set('image', image)
    return request({ body: form })
  },
  createProduct: (body, image) => {
    const form = new FormData()
    form.set('action', 'create_product')
    form.set('product', JSON.stringify(body))
    if (image) form.set('image', image)
    return request({ body: form })
  },
  imageUrl: (id) => `${SOKO_API_URL}?photo=${encodeURIComponent(id)}`,
  sellerLogoUrl: (url) => url ? new URL(url, SOKO_API_URL).toString() : '',
}
