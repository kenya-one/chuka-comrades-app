import { useCallback, useEffect, useState } from 'react'
import { WhatsAppLogo } from './BrandLogos'
import { sokoApi } from '../lib/soko'
import './SokoPage.css'

const publicAsset = (filename) => `${import.meta.env.BASE_URL}${filename}`

const CATEGORIES = ['Electronics & gadgets', 'Clothing & shoes', 'Books & stationery', 'Food & snacks', 'Beauty & personal care', 'Hotels & cafes', 'Sports & fitness', 'Laundry & cleaning', 'Gas & cooking fuel', 'Groceries & household', 'Food delivery & catering', 'Transport & delivery', 'Repairs & maintenance', 'Tutoring & academic services', 'Beauty services', 'Printing & cyber services', 'Services', 'Other']
const SERVICE_CATEGORIES = new Set(['Laundry & cleaning', 'Transport & delivery', 'Repairs & maintenance', 'Tutoring & academic services', 'Beauty services', 'Printing & cyber services', 'Services'])
function isHotelBusiness(value) { return /hotel|cafe|café|restaurant/i.test(String(value || '')) }
const CONDITIONS = [{ value: 'new', label: 'New' }, { value: 'like_new', label: 'Like new' }, { value: 'good', label: 'Good' }, { value: 'fair', label: 'Fair' }]
const emptyProduct = { title: '', description: '', category: '', item_condition: 'good', price_kes: '', quantity: '1' }

function money(value) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(value || 0)
  ).replace('KES', 'KSh')
}

function SokoProductCard({ product, onOrder, onStore }) {
  const phone = String(product.whatsapp || product.phone || '').replace(/\D/g, '').replace(/^0/, '254')
  const callNumber = String(product.phone || '').trim().replace(/[^+\d]/g, '')
  const whatsappUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hi, I saw ${product.title} on Chuka Soko. Is it still available?`)}` : ''
  const condition = CONDITIONS.find((item) => item.value === product.item_condition)?.label || 'Good'
  const isService = SERVICE_CATEGORIES.has(product.category)
  return <article className="soko-product-card"><div className="soko-product-image-wrap"><img src={sokoApi.imageUrl(product.id)} alt={product.title} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextElementSibling?.classList.add('visible') }}/><span className="soko-product-image-fallback">🛍️</span>{!isService && <span className="soko-product-condition">{condition}</span>}</div><div className="soko-product-body"><div className="soko-product-tags"><span>{product.category}</span><span>{product.business_type || (product.seller_type === 'business' ? 'Student business' : 'Personal seller')}</span></div><h3>{product.title}</h3><strong className="soko-product-price">{money(product.price_kes)}</strong><p>{product.description || 'Message the seller for more details.'}</p><div className="soko-product-seller"><span className="soko-shop-avatar">{product.seller_logo_url ? <img src={sokoApi.sellerLogoUrl(product.seller_logo_url)} alt="" loading="lazy"/> : (product.shop_name || 'C').trim().slice(0, 1).toUpperCase()}</span><span><b>{product.shop_name}</b><small>{product.location || 'Chuka University'}</small>{product.opening_times && <small className="soko-opening-times">Hours: {product.opening_times}</small>}</span>{!isService && Number(product.quantity) > 0 && <small className="soko-stock">{product.quantity} available</small>}</div>{product.google_maps_url && <a className="soko-map-link" href={product.google_maps_url} target="_blank" rel="noopener noreferrer"><img src={`${import.meta.env.BASE_URL}google-maps-logo.svg`} alt="Google Maps"/> Open location ↗</a>}<div className="soko-product-actions"><button type="button" className="soko-order-button" onClick={() => onOrder(product)}>{isService ? 'Book service' : isHotelBusiness(product.business_type) ? 'Order from menu' : 'Place order'}</button><button type="button" className="soko-store-button" onClick={() => onStore(product)}>{isHotelBusiness(product.business_type) || product.category === 'Food & snacks' ? 'View menu' : 'View shop'}</button>{whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="soko-contact-whatsapp"><WhatsAppLogo size={18} className="soko-whatsapp-logo"/> WhatsApp seller</a>}{callNumber && <a href={`tel:${callNumber}`} className="soko-contact-phone" aria-label={`Call ${product.shop_name} at ${product.phone}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.7 2.79a2 2 0 0 1-.45 2.11L8.1 9.87a16 16 0 0 0 6 6l1.25-1.25a2 2 0 0 1 2.11-.45c.9.35 1.83.58 2.79.7A2 2 0 0 1 22 16.92Z"/></svg><span>Call seller</span></a>}</div></div></article>
}

function SokoPage() {
  const [products, setProducts] = useState([])
  const [seller, setSeller] = useState(null)
  const [myProducts, setMyProducts] = useState([])
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const [screen, setScreen] = useState('feed')
  const [sellerType, setSellerType] = useState('')
  const [editingSellerProfile, setEditingSellerProfile] = useState(false)
  const [stockEditorProductId, setStockEditorProductId] = useState('')
  const [stockDraft, setStockDraft] = useState('')
  const [sellerForm, setSellerForm] = useState({ shop_name: '', about: '', phone: '', whatsapp: '', location: '', opening_times: '', business_type: '', google_maps_url: '' })
  const [orders, setOrders] = useState([])
  const [buyerOrders, setBuyerOrders] = useState([])
  const [storeData, setStoreData] = useState(null)
  const [sales, setSales] = useState([])
  const [stats, setStats] = useState({})
  const [businessLogo, setBusinessLogo] = useState(null)
  const [businessLogoPreview, setBusinessLogoPreview] = useState('')
  const [productForm, setProductForm] = useState(emptyProduct)
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadFeed = useCallback(async (query = '', category = '') => {
    setLoading(true)
    setError('')
    try {
      const result = await sokoApi.feed(query, category)
      setProducts((result.products || []).map((item) => ({ ...item, id: String(item.id) })))
    } catch (loadError) {
      setError(loadError.message || 'The Chuka Soko feed could not load.')
    } finally { setLoading(false) }
  }, [])

  const loadMine = useCallback(async () => {
    try {
      const result = await sokoApi.mine()
      setSeller(result.seller || null)
      setMyProducts(result.products || [])
      setOrders(result.orders || []); setSales(result.sales || []); setStats(result.stats || {})
      if (result.seller) {
        setSellerForm({ shop_name: result.seller.shop_name || '', about: result.seller.about || '', phone: result.seller.phone || '', whatsapp: result.seller.whatsapp || '', location: result.seller.location || '', opening_times: result.seller.opening_times || '', business_type: result.seller.business_type || '', google_maps_url: result.seller.google_maps_url || '' })
      }
    } catch (loadError) {
      if (!error) setError(loadError.message || 'Your seller profile could not load.')
    }
  }, [])

  useEffect(() => { void loadFeed(); void loadMine() }, [loadFeed, loadMine])
  useEffect(() => { if (!image) { setImagePreview(''); return undefined } const url = URL.createObjectURL(image); setImagePreview(url); return () => URL.revokeObjectURL(url) }, [image])
  useEffect(() => { if (!businessLogo) { setBusinessLogoPreview(''); return undefined } const url = URL.createObjectURL(businessLogo); setBusinessLogoPreview(url); return () => URL.revokeObjectURL(url) }, [businessLogo])

  async function handleSearch(event) { event.preventDefault(); await loadFeed(search, activeCategory) }
  async function handleCategory(category) { setActiveCategory(category); await loadFeed(search, category) }
  function startSelling() { setError(''); setNotice(''); setSellerType(''); setScreen('seller') }
  function selectSellerType(type) { setSellerType(type); setProductForm(emptyProduct); setImage(null); setError(''); setNotice('') }
  function setProductField(field, value) { setProductForm((current) => ({ ...current, [field]: value })) }

  async function submitBusiness(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      const result = await sokoApi.registerBusiness(sellerForm, businessLogo)
      setNotice(result.message || 'Your seller profile is ready.')
      setBusinessLogo(null)
      await loadMine(); setSellerType(''); setScreen('seller')
    } catch (submitError) { setError(submitError.message || 'Your seller profile could not be saved.') }
    finally { setBusy(false) }
  }

  async function submitSellerProfile(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      const result = await sokoApi.updateSeller(sellerForm, businessLogo)
      setNotice(result.message || 'Your seller profile has been updated.')
      setBusinessLogo(null)
      setEditingSellerProfile(false)
      await loadMine()
    } catch (submitError) { setError(submitError.message || 'Your seller profile could not be updated.') }
    finally { setBusy(false) }
  }

  async function submitProduct(event) {
    event.preventDefault()
    if (!image) { setError('Add a clear photo of the product.'); return }
    setBusy(true); setError(''); setNotice('')
    try {
      const result = sellerType === 'one_time' && !seller
        ? await sokoApi.createOneTimeListing({ seller: sellerForm, product: productForm }, image)
        : await sokoApi.createProduct(productForm, image)
      setNotice(result.message || 'Your product is now on Chuka Soko.')
      setImage(null); setProductForm(emptyProduct)
      await Promise.all([loadFeed('', ''), loadMine()])
      setScreen(sellerType === 'one_time' || seller?.seller_type === 'one_time' ? 'seller' : 'feed'); setSellerType('')
    } catch (submitError) { setError(submitError.message || 'This product could not be listed.') }
    finally { setBusy(false) }
  }

  async function placeOrder(product) {
    const buyer_name = window.prompt('Your name for the order:')?.trim()
    if (!buyer_name) return
    const buyer_phone = window.prompt('Phone number the seller can reach you on:')?.trim()
    if (!buyer_phone) return
    const serviceOrder = SERVICE_CATEGORIES.has(product.category)
    const quantity = serviceOrder ? 1 : Number(window.prompt(`Quantity (up to ${product.quantity} available):`, '1'))
    if (!Number.isInteger(quantity) || quantity < 1 || (!serviceOrder && quantity > Number(product.quantity))) { setError('Enter a valid quantity within the available stock.'); return }
    let hospitalityDetails = {}
    if (isHotelBusiness(product.business_type)) {
      const fulfillmentChoice = window.prompt('Pickup or delivery? Type pickup or delivery:', 'pickup')?.trim().toLowerCase()
      if (!fulfillmentChoice || !['pickup','delivery'].includes(fulfillmentChoice)) { setError('Choose pickup or delivery.'); return }
      const delivery_address = fulfillmentChoice === 'delivery' ? window.prompt('Delivery address:')?.trim() : ''
      if (fulfillmentChoice === 'delivery' && !delivery_address) return
      const requested_time = window.prompt('When should the hotel prepare it? Enter a requested time (or leave blank for ASAP). The hotel will call to confirm.', '')?.trim() || 'As soon as possible'
      hospitalityDetails = { fulfillment: fulfillmentChoice, delivery_address, requested_time }
    }
    try { const result = await sokoApi.order({ product_id: product.id, item_name: product.title, buyer_name, buyer_phone, quantity, ...hospitalityDetails }); setNotice(result.message); await loadMine(); await openMyOrders() }
    catch (e) { setError(e.message || 'Could not place this order.') }
  }

  async function openMyOrders() {
    setError('')
    try { const result = await sokoApi.myOrders(); setBuyerOrders(result.orders || []); setScreen('orders') }
    catch (e) { setError(e.message || 'Your orders could not be loaded.') }
  }

  async function openStore(product) {
    setError(''); setStoreData(null)
    try { const result = await sokoApi.store(product.seller_uid); setStoreData(result); setScreen('shop') }
    catch (e) { setError(e.message || 'This business page could not be loaded.') }
  }

  async function confirmOrder(order) {
    const serviceOrder = SERVICE_CATEGORIES.has(order.category)
    if (!window.confirm(serviceOrder ? `Mark the ${order.title} booking as completed?` : `Confirm ${order.quantity} × ${order.title} as sold? This deducts stock and records the sale.`)) return
    const payment_method = window.prompt('Payment method (mpesa, cash, or other):', 'mpesa')?.trim().toLowerCase() || 'other'
    try { const result = await sokoApi.confirmOrder(order.id, payment_method); setNotice(result.message); await Promise.all([loadMine(), loadFeed()]) }
    catch (e) { setError(e.message || 'Could not confirm this sale.') }
  }

  async function updateHotelOrder(order, status) {
    let confirmedTime = ''
    if (status === 'confirmed' && order.requested_time) {
      confirmedTime = window.prompt(`After calling ${order.buyer_name}, enter the agreed preparation or pickup time (leave blank if you confirmed their requested time):`, order.requested_time)?.trim() || order.requested_time
    }
    if (status === 'declined' && !window.confirm(`Decline order #${order.id}? The customer will be notified and the reserved stock returned.`)) return
    try {
      const result = await sokoApi.updateHotelOrder(order.id, status, confirmedTime)
      setNotice(result.message + (result.customer_notified ? ' Customer notified on WhatsApp.' : ' WhatsApp notification could not be delivered.'))
      await Promise.all([loadMine(), loadFeed()])
    } catch (e) { setError(e.message || 'Could not update the hotel order.') }
  }

  async function cancelOrder(order) {
    if (!window.confirm('Decline this order? The buyer will need to contact you for an alternative.')) return
    try { const result = await sokoApi.cancelOrder(order.id); setNotice(result.message); await loadMine() }
    catch (e) { setError(e.message || 'Could not decline this order.') }
  }

  async function updateStock(product) {
    setStockEditorProductId((current) => current === String(product.id) ? '' : String(product.id))
    setStockDraft(String(product.quantity))
  }

  async function saveStock(product) {
    const quantity = Number(stockDraft)
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 10000) { setError('Stock must be a whole number from 0 to 10,000.'); return }
    try { const result = await sokoApi.setStock(product.id, quantity); setNotice(result.message); await Promise.all([loadMine(), loadFeed()]) }
    catch (e) { setError(e.message || 'Could not update stock.') }
    finally { setStockEditorProductId('') }
  }

  async function markSoldOut(product) {
    if (!window.confirm(`Mark ${product.title} as sold out? This sets its available stock to zero.`)) return
    try { const result = await sokoApi.markSoldOut(product.id); setNotice(result.message); await Promise.all([loadMine(), loadFeed()]) }
    catch (e) { setError(e.message || 'Could not update stock.') }
  }

  async function deleteProduct(product) {
    const confirmed = window.confirm(`Delete “${product.title}” from Chuka Soko? If it has customer orders or sales, it will be removed from the public feed while that history stays in your dashboard.`)
    if (!confirmed) return
    try { const result = await sokoApi.deleteProduct(product.id); setNotice(result.message || 'Product removed from Chuka Soko.'); await Promise.all([loadMine(), loadFeed(search, activeCategory)]) }
    catch (e) { setError(e.message || 'This product could not be deleted.') }
  }

  async function recordDirectSale(product) {
    const quantity = Number(window.prompt(`How many ${product.title} sold? (${product.quantity} in stock)`, '1'))
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > Number(product.quantity)) { setError('Enter a valid quantity within the available stock.'); return }
    const buyer_name = window.prompt('Buyer name (optional):')?.trim() || ''
    const payment_method = window.prompt('Payment method (mpesa, cash, or other):', 'mpesa')?.trim().toLowerCase() || 'other'
    try { const result = await sokoApi.recordSale({ product_id: product.id, quantity, buyer_name, payment_method }); setNotice(result.message); await Promise.all([loadMine(), loadFeed()]) }
    catch (e) { setError(e.message || 'Could not record this sale.') }
  }

  const visibleMyProducts = myProducts.filter((item) => item.status !== 'hidden')
  const stockProducts = visibleMyProducts.filter((item) => !SERVICE_CATEGORIES.has(item.category))
  const inStockCount = stockProducts.filter((item) => Number(item.quantity) > 0 && item.status === 'published').length
  const outOfStockCount = stockProducts.filter((item) => Number(item.quantity) < 1 || item.status === 'sold').length
  const unitsInStock = stockProducts.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0)

  return <main className={`soko-page${screen === 'feed' ? ' soko-landing' : ''}`}>
    <header className="soko-market-header">
      <button type="button" className="soko-market-brand" onClick={() => { setScreen('feed'); setStoreData(null) }} aria-label="Chuka Soko home"><img src={publicAsset('chuka-soko-logo.jpeg')} alt=""/><span><strong>CHUKA <em>SOKO</em></strong><small>Your campus marketplace</small></span></button>
      <form className="soko-search-form" onSubmit={handleSearch}><span aria-hidden="true">⌕</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, shops, food, services…" aria-label="Search Soko products"/><button type="submit" disabled={loading}>{loading ? 'Searching…' : 'Search'}</button></form>
      <nav className="soko-market-actions" aria-label="Soko shortcuts"><button type="button" className="soko-my-orders-button" onClick={() => void openMyOrders()}><span aria-hidden="true">▤</span> My orders</button><button type="button" className="soko-sell-button" onClick={seller ? () => { setScreen('seller'); setSellerType('') } : startSelling}>{seller ? 'My seller page' : 'Sell on Soko'} <span aria-hidden="true">→</span></button></nav>
    </header>

    {screen === 'feed' && <section className="soko-hero"><div className="soko-hero-copy"><span className="eyebrow">CHUKA COMMUNITY MARKETPLACE</span><h1>Find it. Love it.<br/><em>Buy it on Soko.</em></h1><p>Shop products, meals and services from student sellers around Chuka.</p><div className="soko-trust-points"><span>◎ Made for Chuka</span><span>↗ Connect with sellers</span></div><div className="soko-hero-buttons"><button type="button" className="soko-sell-button" onClick={seller ? () => { setScreen('seller'); setSellerType('') } : startSelling}>{seller ? 'Open my seller page' : 'Start selling'} <span aria-hidden="true">→</span></button><button type="button" className="soko-hero-browse" onClick={() => document.getElementById('soko-listings')?.scrollIntoView({ behavior: 'smooth' })}>Explore listings ↓</button></div></div><div className="soko-hero-logo"><img src={publicAsset('chuka-soko-logo.jpeg')} alt="Chuka Soko — Fresh, trade, community"/></div><div className="soko-hero-ribbon"><span>Fresh finds</span><b>around campus</b></div></section>}

    {error && <p className="soko-message error-message" role="alert">{error}</p>}{notice && <p className="soko-message success-message" role="status">{notice}</p>}

    {screen === 'orders' && <section className="soko-standalone-panel"><header className="soko-panel-heading"><div><span className="eyebrow">YOUR PURCHASES</span><h2>My orders</h2><p>Track orders and bookings from Chuka Soko businesses.</p></div><button type="button" className="soko-close-panel" onClick={() => setScreen('feed')}>Back to Soko</button></header>{buyerOrders.length ? <div className="soko-buyer-orders">{buyerOrders.map((order) => { const phone = String(order.whatsapp || order.phone || '').replace(/\D/g, '').replace(/^0/, '254'); const whatsappUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hi, I am following up on my Chuka Soko order for ${order.title}.`)}` : ''; return <article className="soko-buyer-order" key={order.id}><div><span className={`soko-listing-status ${order.status}`}>{order.status}</span><h3>{order.title}</h3><p>{order.shop_name} · {order.category}</p><small>{order.quantity} × {money(order.unit_price_kes)} · {money(order.quantity * order.unit_price_kes)}</small><small>{new Date(order.created_at.replace(' ', 'T')).toLocaleString('en-KE')}</small></div><div className="soko-buyer-order-actions">{order.google_maps_url && <a className="soko-map-link" href={order.google_maps_url} target="_blank" rel="noopener noreferrer"><img src={`${import.meta.env.BASE_URL}google-maps-logo.svg`} alt="Google Maps"/> Directions</a>}{whatsappUrl && <a className="soko-contact-whatsapp" href={whatsappUrl} target="_blank" rel="noopener noreferrer"><WhatsAppLogo size={18}/> Contact business</a>}</div></article> })}</div> : <div className="soko-empty"><span>📦</span><h3>No orders yet</h3><p>When you order a product, meal, or service, its status will show up here.</p><button type="button" className="soko-sell-button" onClick={() => setScreen('feed')}>Browse Soko</button></div>}</section>}

    {screen === 'shop' && storeData?.shop && <section className="soko-standalone-panel soko-store-page"><header className="soko-panel-heading"><div><span className="eyebrow">CHUKA SOKO BUSINESS</span><h2>{storeData.shop.shop_name}</h2><p>{storeData.shop.business_type || 'Local business'}{storeData.shop.location ? ` · ${storeData.shop.location}` : ''}</p></div><button type="button" className="soko-close-panel" onClick={() => { setScreen('feed'); setStoreData(null) }}>Back to Soko</button></header><div className="soko-store-profile">{storeData.shop.seller_logo_url ? <img className="soko-business-avatar" src={sokoApi.sellerLogoUrl(storeData.shop.seller_logo_url)} alt={`${storeData.shop.shop_name} logo`}/> : <span className="soko-business-avatar">{storeData.shop.shop_name.slice(0, 1).toUpperCase()}</span>}<div><p>{storeData.shop.about || 'Explore this business’s products and services.'}</p>{storeData.shop.opening_times && <small>Opening times: {storeData.shop.opening_times}</small>}{storeData.shop.google_maps_url && <a className="soko-map-link" href={storeData.shop.google_maps_url} target="_blank" rel="noopener noreferrer"><img src={`${import.meta.env.BASE_URL}google-maps-logo.svg`} alt="Google Maps"/> Find us on Maps ↗</a>}</div></div><h3 className="soko-menu-heading">{storeData.products.some((item) => item.category === 'Food & snacks') || /hotel|cafe|restaurant|food/i.test(storeData.shop.business_type || '') ? 'Menu and available items' : 'Products and services'}</h3>{storeData.products.length ? <div className="soko-product-grid">{storeData.products.map((product) => <SokoProductCard key={product.id} product={product} onOrder={placeOrder} onStore={openStore}/>)}</div> : <div className="soko-empty"><h3>Nothing available right now</h3><p>Check back later or contact the business.</p></div>}</section>}

    {screen === 'seller' && <section className="soko-seller-panel"><header className="soko-panel-heading"><div><span className="eyebrow">SELL ON CHUKA SOKO</span><h2>{seller ? (seller.seller_type === 'business' ? seller.shop_name : 'Personal seller profile') : 'Choose how you want to sell'}</h2><p>{seller ? 'Manage your seller profile and product listings.' : 'You can sell through your business or start as a personal seller.'}</p></div><button className="soko-close-panel" type="button" onClick={() => { setScreen('feed'); setSellerType(''); setError(''); setNotice('') }}>Back to Soko</button></header>
      {!seller && !sellerType && <div className="soko-seller-choice"><button type="button" className="soko-seller-choice-card" onClick={() => selectSellerType('business')}><span>🏪</span><strong>I have a business</strong><small>Create a shop profile and add products whenever you need.</small><b>Set up a shop →</b></button><button type="button" className="soko-seller-choice-card" onClick={() => selectSellerType('one_time')}><span>📦</span><strong>I’m selling personally</strong><small>Start with one item and add more products later, without setting up a shop.</small><b>Start selling →</b></button></div>}

      {!seller && sellerType === 'business' && <form className="soko-form" onSubmit={submitBusiness}><h3>Business seller profile</h3><div className="soko-form-grid"><label>Business or shop name<input required maxLength={140} value={sellerForm.shop_name} onChange={(event) => setSellerForm((current) => ({ ...current, shop_name: event.target.value }))} placeholder="e.g. Ndagani Tech Hub"/></label><label>Phone number<input required type="tel" maxLength={40} value={sellerForm.phone} onChange={(event) => setSellerForm((current) => ({ ...current, phone: event.target.value }))} placeholder="0712 345 678"/></label><label>WhatsApp number (for order alerts, optional)<input type="tel" maxLength={40} value={sellerForm.whatsapp} onChange={(event) => setSellerForm((current) => ({ ...current, whatsapp: event.target.value }))} placeholder="0712 345 678"/><small>Hotel and café orders and customer messages are sent to this number. Leave blank to use your phone number.</small></label><label>Campus location (optional)<input maxLength={160} value={sellerForm.location} onChange={(event) => setSellerForm((current) => ({ ...current, location: event.target.value }))} placeholder="Chuka town, Ndagani…"/></label><label>Business type<input list="soko-business-types" maxLength={80} value={sellerForm.business_type} onChange={(event) => setSellerForm((current) => ({ ...current, business_type: event.target.value }))} placeholder="Hotel or café, restaurant, shop, laundry…"/><datalist id="soko-business-types"><option>Hotel or café</option><option>Restaurant</option><option>Café</option><option>Shop or retail</option><option>Laundry business</option><option>Gas point</option><option>Salon</option><option>Other</option></datalist></label><label>Google Maps location link<input type="url" maxLength={500} value={sellerForm.google_maps_url} onChange={(event) => setSellerForm((current) => ({ ...current, google_maps_url: event.target.value }))} placeholder="Paste your Google Maps share link"/></label></div><label className="soko-business-logo-field">Business logo (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setBusinessLogo(event.target.files?.[0] || null)}/><small>JPG, PNG, or WebP · up to 5 MB</small></label>{businessLogoPreview && <img className="soko-business-logo-preview" src={businessLogoPreview} alt="Business logo preview"/>}<label>Opening times<textarea maxLength={400} value={sellerForm.opening_times} onChange={(event) => setSellerForm((current) => ({ ...current, opening_times: event.target.value }))} placeholder={'Monday–Friday: 8:00 am–8:00 pm\nSaturday: 9:00 am–5:00 pm\nSunday: Closed'}/></label><label>About your business<textarea maxLength={1000} value={sellerForm.about} onChange={(event) => setSellerForm((current) => ({ ...current, about: event.target.value }))} placeholder="What do you sell? When can students reach you?"/></label><button className="soko-sell-button" type="submit" disabled={busy}>{busy ? 'Saving shop…' : 'Create business seller profile'}</button></form>}

      {(!seller && sellerType === 'one_time') && <form className="soko-form" onSubmit={submitProduct}><h3>List your first item</h3><div className="soko-form-grid"><label>Your name<input required maxLength={140} value={sellerForm.shop_name} onChange={(event) => setSellerForm((current) => ({ ...current, shop_name: event.target.value }))} placeholder="Name shown to buyers"/></label><label>Phone number<input required type="tel" maxLength={40} value={sellerForm.phone} onChange={(event) => setSellerForm((current) => ({ ...current, phone: event.target.value }))} placeholder="0712 345 678"/></label><label>WhatsApp number (optional)<input type="tel" maxLength={40} value={sellerForm.whatsapp} onChange={(event) => setSellerForm((current) => ({ ...current, whatsapp: event.target.value }))} placeholder="0712 345 678"/></label><label>Campus location (optional)<input maxLength={160} value={sellerForm.location} onChange={(event) => setSellerForm((current) => ({ ...current, location: event.target.value }))} placeholder="Chuka town, Ndagani…"/></label><label>Google Maps location link<input type="url" maxLength={500} value={sellerForm.google_maps_url} onChange={(event) => setSellerForm((current) => ({ ...current, google_maps_url: event.target.value }))} placeholder="Paste your Google Maps share link"/></label></div><ProductFormFields product={productForm} onChange={setProductField} image={image} imagePreview={imagePreview} onImage={setImage}/><button className="soko-sell-button" type="submit" disabled={busy}>{busy ? 'Publishing item…' : 'Publish item'}</button><small className="soko-form-hint">You can add more products later from your seller page.</small></form>}

      {seller && <>
        <div className="soko-business-summary"><div className="soko-seller-brand-image">{seller.seller_logo_url ? <img src={sokoApi.sellerLogoUrl(seller.seller_logo_url)} alt={`${seller.shop_name} logo`}/> : visibleMyProducts.find((item) => item.status === 'published') ? <img src={sokoApi.imageUrl(visibleMyProducts.find((item) => item.status === 'published').id)} alt={`${seller.shop_name} product image`}/> : <span>{seller.shop_name.slice(0, 1).toUpperCase()}</span>}</div><div className="soko-seller-profile-main"><span className="soko-business-badge">{seller.seller_type === 'business' ? (seller.business_type || 'BUSINESS SELLER') : 'PERSONAL SELLER'}</span><h2>{seller.shop_name}</h2><p>{seller.seller_type === 'business' ? (seller.about || 'Your Chuka Soko business profile') : 'Independent seller on Chuka Soko'}</p><div className="soko-seller-profile-details"><span>☎ {seller.phone}</span>{seller.whatsapp && <span><WhatsAppLogo size={14}/> +{seller.whatsapp}</span>}{seller.location && <span>⌖ {seller.location}</span>}{seller.opening_times && <span>◷ {seller.opening_times}</span>}</div></div><button type="button" className="soko-edit-profile" onClick={() => { setEditingSellerProfile((current) => !current); setError(''); setNotice('') }}>{editingSellerProfile ? 'Close editor' : 'Edit profile'}</button>{seller.google_maps_url && <a className="soko-seller-map" href={seller.google_maps_url} target="_blank" rel="noopener noreferrer"><img src={`${import.meta.env.BASE_URL}google-maps-logo.svg`} alt="Google Maps"/> View seller location ↗</a>}</div>
        {editingSellerProfile && <form className="soko-form" onSubmit={submitSellerProfile}><h3>Edit seller profile</h3><SellerProfileFields seller={seller} form={sellerForm} onChange={(field, value) => setSellerForm((current) => ({ ...current, [field]: value }))} logo={businessLogo} logoPreview={businessLogoPreview} onLogo={setBusinessLogo}/><div className="soko-form-actions"><button className="soko-sell-button" type="submit" disabled={busy}>{busy ? 'Saving profile…' : 'Save profile changes'}</button><button type="button" className="soko-contact-link" onClick={() => { setEditingSellerProfile(false); setBusinessLogo(null) }}>Cancel</button></div></form>}
        <section className="soko-dashboard"><header><div><span className="eyebrow">SELLER DASHBOARD</span><h3>Sales, orders &amp; stock</h3></div><button type="button" className="soko-refresh-button" onClick={() => void loadMine()}>Refresh</button></header><div className="soko-dashboard-stats"><article><small>Sales today</small><b>{money(stats.today_revenue)}</b></article><article><small>Items sold today</small><b>{stats.today_units_sold || 0}</b></article><article><small>Orders waiting</small><b>{stats.pending_orders || 0}</b></article><article><small>All time sales</small><b>{money(stats.all_time_revenue)}</b></article><article className="soko-stock-stat"><small>Products in stock</small><b>{inStockCount}</b></article><article className="soko-stock-stat"><small>Units available</small><b>{unitsInStock}</b></article><article className="soko-out-stat"><small>Out of stock</small><b>{outOfStockCount}</b></article></div><section className="soko-orders"><h4>{isHotelBusiness(seller.business_type) ? 'Hotel & café orders' : 'Customer orders'}</h4>{orders.length ? orders.map((order) => <article className="soko-order-row" key={order.id}><div><b>#{order.id} · {order.title} × {order.quantity}</b><small>{order.buyer_name} · {order.buyer_phone} · {money(order.quantity * order.unit_price_kes)}</small><small>{order.fulfillment === 'delivery' ? `Delivery to ${order.delivery_address}` : 'Pickup'} · Requested: {order.requested_time || 'Not specified'}</small>{order.confirmed_time && <small>Hotel confirmed: {order.confirmed_time}</small>}<small>{new Date(order.created_at.replace(' ', 'T')).toLocaleString('en-KE')}</small></div><a className="soko-order-call" href={`tel:${order.buyer_phone}`}>Call customer</a><span className={`soko-listing-status ${order.status}`}>{order.status.replaceAll('_', ' ')}</span>{isHotelBusiness(seller.business_type) ? <span className="soko-order-actions">{order.status === 'awaiting_call' && <><button type="button" className="soko-order-button" onClick={() => void updateHotelOrder(order, 'confirmed')}>Confirm after call</button><button type="button" className="soko-decline-button" onClick={() => void updateHotelOrder(order, 'declined')}>Decline</button></>}{order.status === 'confirmed' && <button type="button" className="soko-order-button" onClick={() => void updateHotelOrder(order, 'preparing')}>Start preparing</button>}{order.status === 'preparing' && <button type="button" className="soko-order-button" onClick={() => void updateHotelOrder(order, 'ready')}>Mark ready</button>}{order.status === 'ready' && <button type="button" className="soko-order-button" onClick={() => void updateHotelOrder(order, 'completed')}>Collected / delivered</button>}</span> : order.status === 'pending' && <span className="soko-order-actions"><button type="button" className="soko-order-button" onClick={() => void confirmOrder(order)}>{SERVICE_CATEGORIES.has(order.category) ? 'Complete booking' : 'Confirm sold'}</button><button type="button" className="soko-decline-button" onClick={() => void cancelOrder(order)}>Decline</button></span>}</article>) : <p>No buyer orders yet. They will appear here as customers order from your menu.</p>}</section><section className="soko-sales"><h4>My sales</h4>{sales.length ? sales.slice(0, 8).map((sale) => { const item = myProducts.find((product) => String(product.id) === String(sale.product_id)); return <article className="soko-sale-row" key={sale.id}><span><b>{item?.title || 'Product'}</b><small>{sale.source === 'order' ? 'Soko order' : 'Direct sale'} · {String(sale.payment_method || 'other').toUpperCase()}{sale.buyer_name ? ` · ${sale.buyer_name}` : ''} · {sale.quantity} sold</small></span><strong>{money(sale.quantity * sale.unit_price_kes)}</strong><small>{new Date(sale.sold_at.replace(' ', 'T')).toLocaleString('en-KE')}</small></article> }) : <p>Confirmed orders and direct sales will be tracked here.</p>}</section></section>
        <form className="soko-form" onSubmit={submitProduct}><h3>{isHotelBusiness(seller.business_type) ? 'Add a menu item' : seller.seller_type === 'business' ? 'List a product' : 'Add another product'}</h3><ProductFormFields product={productForm} onChange={setProductField} image={image} imagePreview={imagePreview} onImage={setImage}/><button className="soko-sell-button" type="submit" disabled={busy}>{busy ? 'Publishing…' : isHotelBusiness(seller.business_type) ? 'Publish menu item' : seller.seller_type === 'business' ? 'Publish product' : 'Publish another item'}</button></form>
        <div className="soko-my-listings"><header className="soko-inventory-header"><div><span className="eyebrow">YOUR INVENTORY</span><h3>Products &amp; services <span>{visibleMyProducts.length}</span></h3></div><small>{inStockCount} in stock · {outOfStockCount} out of stock · {unitsInStock} units</small></header>{visibleMyProducts.length ? visibleMyProducts.map((item) => { const isService = SERVICE_CATEGORIES.has(item.category); const available = Number(item.quantity) > 0 && item.status === 'published'; const editingStock = stockEditorProductId === String(item.id); return <article key={item.id} className={`soko-my-listing${available ? ' is-in-stock' : ' is-out-of-stock'}`}><div className="soko-inventory-photo">{item.status !== 'hidden' && <img src={sokoApi.imageUrl(item.id)} alt="" loading="lazy"/>}<span aria-hidden="true">{isService ? '✦' : '▣'}</span></div><div className="soko-inventory-info"><span className={`soko-inventory-stock ${isService ? 'service-stock' : available ? 'in-stock' : 'out-stock'}`}>{isService ? 'Booking available' : available ? 'In stock' : 'Out of stock'}</span><b>{item.title}</b><small>{item.category}{!isService && ` · ${item.quantity} ${Number(item.quantity) === 1 ? 'unit' : 'units'} available`}</small></div><strong className="soko-inventory-price">{money(item.price_kes)}</strong><span className="soko-listing-actions">{available && !isService && <button type="button" className="soko-record-sale" onClick={() => void recordDirectSale(item)}>Record sale</button>}{!isService && <><button type="button" className="soko-stock-button" onClick={() => void updateStock(item)}>{editingStock ? 'Close stock editor' : available ? 'Edit stock' : 'Set in stock'}</button>{available && <button type="button" className="soko-stock-out-button" onClick={() => void markSoldOut(item)}>Mark out of stock</button>}</>}<button type="button" className="soko-decline-button" onClick={() => void deleteProduct(item)}>Delete</button></span>{editingStock && <form className="soko-stock-editor" onSubmit={(event) => { event.preventDefault(); void saveStock(item) }}><label>Quantity in stock<input type="number" min="0" max="10000" step="1" required value={stockDraft} onChange={(event) => setStockDraft(event.target.value)}/></label><small>Set quantity to 0 to mark this product out of stock.</small><button className="soko-stock-save" type="submit">Save stock</button></form>}</article> }) : <div className="soko-empty"><h3>No products listed yet</h3><p>Add multiple products above and manage their stock here.</p></div>}</div>
      </>}
    </section>}

    {screen !== 'orders' && screen !== 'shop' && <section className="soko-browse-layout" id="soko-listings">
      <aside className="soko-category-sidebar"><div><span className="eyebrow">SHOP BY</span><h2>Categories</h2></div>{CATEGORIES.map((category, index) => <button type="button" key={category} className={activeCategory === category ? 'active' : ''} onClick={() => void handleCategory(category)}><span aria-hidden="true">{['▣','◇','▤','♨','✦','▥','⚽','◌','♨','▧','♨','↗','⚒','✎','✂','▣','◉','＋'][index]}</span>{category}</button>)}<button type="button" className={!activeCategory ? 'active' : ''} onClick={() => void handleCategory('')}><span aria-hidden="true">▦</span>All categories</button></aside>
      <section className="soko-feed-section"><div className="soko-feed-heading"><div><span className="eyebrow">THE SOKO FEED · CHUKA &amp; NDAGANI</span><h2>{activeCategory || 'Fresh finds around campus'}</h2><p>Discover listings from student sellers and local businesses.</p></div><button type="button" className="soko-refresh-button" onClick={() => void loadFeed(search, activeCategory)} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh'}</button></div>
        {loading && !products.length ? <div className="soko-empty"><span>⌕</span><p>Loading the Soko feed…</p></div> : products.length ? <div className="soko-product-grid">{products.map((product) => <SokoProductCard key={product.id} product={product} onOrder={placeOrder} onStore={openStore}/>)}</div> : <div className="soko-empty"><span>🛍️</span><h3>{error ? 'Soko feed unavailable' : 'No listings here yet'}</h3><p>{error ? 'Start XAMPP MySQL and import database/xampp_soko.sql, then refresh Soko.' : 'Be the first to bring something to the Soko feed.'}</p>{!seller && <button type="button" className="soko-sell-button" onClick={startSelling}>Start selling</button>}</div>}
      </section>
    </section>}
  </main>
}

function ProductFormFields({ product, onChange, image, imagePreview, onImage }) {
  const isService = SERVICE_CATEGORIES.has(product.category)
  return <><div className="soko-form-grid"><label>{isService ? 'Service name' : 'Product name'}<input required maxLength={160} value={product.title} onChange={(event) => onChange('title', event.target.value)} placeholder={isService ? 'What service do you offer?' : 'What are you selling?'}/></label><label>Category<select required value={product.category} onChange={(event) => onChange('category', event.target.value)}><option value="">Choose a category</option>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Price in KSh<input required type="number" min="1" step="1" value={product.price_kes} onChange={(event) => onChange('price_kes', event.target.value)} placeholder="e.g. 850"/></label>{!isService && <label>Condition<select value={product.item_condition} onChange={(event) => onChange('item_condition', event.target.value)}>{CONDITIONS.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>}{!isService && <label>Stock quantity<input required type="number" min="1" max="10000" value={product.quantity} onChange={(event) => onChange('quantity', event.target.value)}/></label>}</div><label>{isService ? 'Service details' : 'Product details'}<textarea maxLength={3000} value={product.description} onChange={(event) => onChange('description', event.target.value)} placeholder={isService ? 'Describe your service, location, turnaround time, and how to book.' : 'Condition, size, collection point, or other details'}/></label><label className="soko-product-photo-field">{isService ? 'Service photo' : 'Product photo'}<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onImage(event.target.files?.[0] || null)}/><small>JPG, PNG, or WebP · up to 5 MB</small></label>{imagePreview && <img className="soko-upload-preview" src={imagePreview} alt={`Preview of ${image?.name || 'product photo'}`}/>}</>
}

function SellerProfileFields({ seller, form, onChange, logo, logoPreview, onLogo }) {
  const isBusiness = seller.seller_type === 'business'
  return <><div className="soko-form-grid"><label>{isBusiness ? 'Business or shop name' : 'Your name'}<input required maxLength={140} value={form.shop_name} onChange={(event) => onChange('shop_name', event.target.value)}/></label><label>Phone number<input required type="tel" maxLength={40} value={form.phone} onChange={(event) => onChange('phone', event.target.value)}/></label><label>WhatsApp number (optional)<input type="tel" maxLength={40} value={form.whatsapp} onChange={(event) => onChange('whatsapp', event.target.value)}/></label><label>Campus location (optional)<input maxLength={160} value={form.location} onChange={(event) => onChange('location', event.target.value)}/></label><label>Google Maps location link<input type="url" maxLength={500} value={form.google_maps_url || ''} onChange={(event) => onChange('google_maps_url', event.target.value)} placeholder="Paste your Google Maps share link"/></label>{isBusiness && <label>Business type<input maxLength={80} value={form.business_type || ''} onChange={(event) => onChange('business_type', event.target.value)} placeholder="Laundry, gas point, shop, salon…"/></label>}</div>{isBusiness && <><label className="soko-business-logo-field">Replace business logo (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onLogo(event.target.files?.[0] || null)}/><small>JPG, PNG, or WebP · up to 5 MB</small></label>{logoPreview ? <img className="soko-business-logo-preview" src={logoPreview} alt="New business logo preview"/> : seller.seller_logo_url && <img className="soko-business-logo-preview" src={sokoApi.sellerLogoUrl(seller.seller_logo_url)} alt={`${seller.shop_name} current logo`}/>}<label>Opening times<textarea maxLength={400} value={form.opening_times || ''} onChange={(event) => onChange('opening_times', event.target.value)} placeholder={'Monday–Friday: 8:00 am–8:00 pm\nSaturday: 9:00 am–5:00 pm\nSunday: Closed'}/></label><label>About your business<textarea maxLength={1000} value={form.about || ''} onChange={(event) => onChange('about', event.target.value)} placeholder="What do you sell? When can students reach you?"/></label></>}</>
}

export default SokoPage
