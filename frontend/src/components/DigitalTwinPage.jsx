import { useCallback, useEffect, useMemo, useState } from 'react'
import { sokoApi } from '../lib/soko'
import './DigitalTwinPage.css'

const filters = [
  { id: 'all', label: 'Everything' },
  { id: 'business', label: 'Businesses' },
  { id: 'event', label: 'Events' },
  { id: 'club', label: 'Clubs & societies' },
  { id: 'hostel', label: 'Accommodation' },
  { id: 'learning', label: 'Learning' },
]

const publicEventStatuses = new Set(['published', 'registration_open'])
const campusMapUrl = 'https://www.openstreetmap.org/export/embed.html?bbox=37.625%2C-0.345%2C37.69%2C-0.292&layer=mapnik&marker=-0.32049%2C37.65719'

function eventIsPublic(event) {
  return publicEventStatuses.has(String(event.status || '').toLowerCase())
}

function mapSearchUrl(location) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
}

function safeExternalMapUrl(url, location) {
  if (typeof url === 'string' && url.trim()) {
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href
    } catch { /* Fall back to a search for the recorded location. */ }
  }
  return mapSearchUrl(location)
}

function locationText(record) {
  return record.location || record.venue || record.area || record.landmark || ''
}

function buildBusinesses(products) {
  const sellers = new Map()
  products.forEach((product) => {
    const key = product.seller_uid || `${product.shop_name || product.seller_type || 'seller'}:${product.location || ''}`
    const seller = sellers.get(key) || {
      id: key,
      kind: 'business',
      title: product.shop_name || 'Chuka Soko seller',
      subtitle: product.business_type || product.category || 'Local business',
      description: product.location || 'Serving customers in the Chuka community.',
      location: product.location || '',
      mapUrl: product.google_maps_url || '',
      items: [],
      source: 'Chuka Soko',
    }
    seller.items.push(product.title)
    sellers.set(key, seller)
  })
  return [...sellers.values()]
}

export default function DigitalTwinPage({
  events = [],
  eventsLoading = false,
  eventsError = '',
  organizations = [],
  hostels = [],
  hostelsLoading = false,
  hostelsError = '',
  onRetryEvents,
  onRetryHostels,
  onOpenEvents,
  onOpenClubs,
  onOpenHostels,
  onOpenSoko,
  onOpenLibrary,
}) {
  const [products, setProducts] = useState([])
  const [sokoLoading, setSokoLoading] = useState(true)
  const [sokoError, setSokoError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  const loadSoko = useCallback(async () => {
    setSokoLoading(true)
    setSokoError('')
    try {
      const result = await sokoApi.feed()
      setProducts(result.products || [])
    } catch (error) {
      setSokoError(error.message || 'Chuka Soko listings could not be loaded.')
    } finally {
      setSokoLoading(false)
    }
  }, [])

  useEffect(() => { void loadSoko() }, [loadSoko])

  const entries = useMemo(() => {
    const businessEntries = buildBusinesses(products)
    const eventEntries = events.filter(eventIsPublic).map((event) => ({
      id: `event-${event.id}`,
      kind: 'event',
      title: event.title || 'Chuka event',
      subtitle: event.category || 'Community event',
      description: event.description || '',
      location: event.venue || '',
      date: event.startAt || '',
      source: 'Events & Clubs',
    }))
    const clubEntries = organizations.map((club) => ({
      id: `club-${club.id}`,
      kind: 'club',
      title: club.name || club.organizationName || 'Chuka club',
      subtitle: String(club.type || club.organizationType || 'Student organization').replaceAll('_', ' '),
      description: club.description || '',
      location: club.location || '',
      source: 'Events & Clubs',
    }))
    const hostelEntries = hostels.map((hostel) => ({
      id: `hostel-${hostel.id}`,
      kind: 'hostel',
      title: hostel.hostel_name || 'Student accommodation',
      subtitle: 'Verified accommodation',
      description: hostel.description || '',
      location: [hostel.area, hostel.landmark].filter(Boolean).join(' · '),
      mapUrl: hostel.location_url || '',
      source: 'Chuka Hostels',
    }))
    const learningEntry = [{
      id: 'learning-chuka-comrades',
      kind: 'learning',
      title: 'Chuka Comrades E-Library',
      subtitle: 'Student learning hub',
      description: 'Open your class units and browse approved notes, CATs, past papers, practicals and learning videos.',
      location: 'Online · Student access',
      source: 'Chuka Comrades Student',
    }]
    return [...businessEntries, ...eventEntries, ...clubEntries, ...hostelEntries, ...learningEntry]
  }, [events, hostels, organizations, products])

  const visibleEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return entries.filter((entry) => {
      const matchesFilter = filter === 'all' || entry.kind === filter
      const searchText = [entry.title, entry.subtitle, entry.description, entry.location, entry.items?.join(' ')].join(' ').toLowerCase()
      return matchesFilter && (!normalizedQuery || searchText.includes(normalizedQuery))
    })
  }, [entries, filter, query])

  const counts = useMemo(() => ({
    businesses: entries.filter((entry) => entry.kind === 'business').length,
    events: entries.filter((entry) => entry.kind === 'event').length,
    clubs: entries.filter((entry) => entry.kind === 'club').length,
    hostels: entries.filter((entry) => entry.kind === 'hostel').length,
  }), [entries])

  function openEntry(entry) {
    if (entry.kind === 'business') onOpenSoko?.()
    if (entry.kind === 'event') onOpenEvents?.()
    if (entry.kind === 'club') onOpenClubs?.()
    if (entry.kind === 'hostel') onOpenHostels?.()
    if (entry.kind === 'learning') onOpenLibrary?.()
  }

  function entryAction(entry) {
    return ({ business: 'Explore on Soko', event: 'View event', club: 'View clubs', hostel: 'View accommodation', learning: 'Open E-Library' })[entry.kind]
  }

  return <main className="digital-twin-page">
    <section className="digital-twin-hero">
      <div className="digital-twin-hero-copy">
        <span className="digital-twin-eyebrow"><span/> CHUKA DIGITAL TWIN · FOUNDATION</span>
        <h1>One connected view of <em>Chuka.</em></h1>
        <p>Explore local businesses, events, student organizations, accommodation and learning services through one trusted directory.</p>
        <form className="digital-twin-search" onSubmit={(event) => event.preventDefault()} role="search">
          <span aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search places, services, events or products" aria-label="Search Chuka"/>
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
        </form>
        <div className="digital-twin-scope"><span>Starting area</span><strong>Chuka town · University surroundings</strong></div>
      </div>
      <div className="digital-twin-map-card">
        <div className="digital-twin-map-heading"><span className="digital-twin-map-pin" aria-hidden="true">⌖</span><div><strong>Chuka University area</strong><small>OpenStreetMap · campus starting point</small></div><a href="https://www.openstreetmap.org/?mlat=-0.32049&mlon=37.65719#map=14/-0.32049/37.65719" target="_blank" rel="noreferrer">Open map ↗</a></div>
        <iframe title="Map centered on Chuka University" src={campusMapUrl} loading="lazy" referrerPolicy="no-referrer"/>
        <p>Listings will gain map pins as their exact locations are verified.</p>
      </div>
    </section>

    <section className="digital-twin-stats" aria-label="Connected data sources">
      <article><span className="digital-twin-stat-icon business">⌂</span><div><small>Local businesses</small><strong>{sokoLoading ? '…' : counts.businesses}</strong></div></article>
      <article><span className="digital-twin-stat-icon events">▦</span><div><small>Public events</small><strong>{eventsLoading ? '…' : counts.events}</strong></div></article>
      <article><span className="digital-twin-stat-icon clubs">◎</span><div><small>Clubs &amp; societies</small><strong>{counts.clubs}</strong></div></article>
      <article><span className="digital-twin-stat-icon hostels">⌂</span><div><small>Verified hostels</small><strong>{hostelsLoading ? '…' : counts.hostels}</strong></div></article>
    </section>

    <section className="digital-twin-directory">
      <div className="digital-twin-directory-heading"><div><span className="digital-twin-eyebrow">CONNECTED CHUKA</span><h2>Explore the directory</h2><p>Public listings are brought in from the services that already support campus life.</p></div><span className="digital-twin-live-badge"><i/> Live sources</span></div>
      <div className="digital-twin-filters" role="group" aria-label="Filter directory">
        {filters.map((item) => <button type="button" key={item.id} className={filter === item.id ? 'selected' : ''} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}{item.id === 'business' && <small>{counts.businesses}</small>}{item.id === 'event' && <small>{counts.events}</small>}{item.id === 'club' && <small>{counts.clubs}</small>}{item.id === 'hostel' && <small>{counts.hostels}</small>}</button>)}
      </div>
      {eventsError && <div className="digital-twin-source-error" role="status"><span>Events &amp; Clubs data could not load.</span><button type="button" onClick={onRetryEvents}>Retry</button></div>}
      {sokoError && <div className="digital-twin-source-error" role="status"><span>Chuka Soko data is temporarily unavailable.</span><button type="button" onClick={() => void loadSoko()}>Retry</button></div>}
      {hostelsError && <div className="digital-twin-source-error" role="status"><span>Hostel listings could not load.</span><button type="button" onClick={onRetryHostels}>Retry</button></div>}
      {sokoLoading && visibleEntries.length === 0 ? <div className="digital-twin-empty"><span>⌕</span><h3>Connecting Chuka’s sources</h3><p>Loading verified businesses and community listings.</p></div> : visibleEntries.length === 0 ? <div className="digital-twin-empty"><span>⌕</span><h3>{query ? 'No matching listings' : 'No listings in this layer yet'}</h3><p>{query ? 'Try another search term or clear the filters.' : 'As this service connects, its public records will appear here.'}</p></div> : <div className="digital-twin-entry-grid">
        {visibleEntries.map((entry) => <article className={`digital-twin-entry digital-twin-entry-${entry.kind}`} key={entry.id}>
          <div className="digital-twin-entry-top"><span className={`digital-twin-kind digital-twin-kind-${entry.kind}`}>{entry.kind === 'hostel' ? 'ACCOMMODATION' : entry.kind.toUpperCase()}</span><small>{entry.source}</small></div>
          <h3>{entry.title}</h3><span className="digital-twin-entry-subtitle">{entry.subtitle}</span>
          {entry.description && <p>{entry.description}</p>}
          {entry.items?.length > 0 && <div className="digital-twin-seller-items"><strong>{entry.items.length} active {entry.items.length === 1 ? 'listing' : 'listings'}</strong><span>{entry.items.slice(0, 3).join(' · ')}{entry.items.length > 3 ? ' · …' : ''}</span></div>}
          <div className="digital-twin-entry-footer">{locationText(entry) ? <a href={safeExternalMapUrl(entry.mapUrl, locationText(entry))} target="_blank" rel="noreferrer">⌖ {locationText(entry)}</a> : <span>⌖ Chuka community</span>}<button type="button" onClick={() => openEntry(entry)}>{entryAction(entry)} <b aria-hidden="true">→</b></button></div>
        </article>)}
      </div>}
    </section>

    <section className="digital-twin-privacy-note"><span aria-hidden="true">◇</span><p><strong>Public information only.</strong> This view excludes student profiles, private messages, customer orders and seller dashboards. Student learning materials remain inside the signed-in E-Library.</p></section>
  </main>
}
