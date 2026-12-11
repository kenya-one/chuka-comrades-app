import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  updatePassword,
  verifyBeforeUpdateEmail,
} from 'firebase/auth'
import { supabase } from './lib/supabase'
import { auth, googleProvider } from './lib/firebase'
import { apiEndpoint } from './lib/apiConfig'
import Preloader from './components/Preloader'
import CommunityFeed from './components/CommunityFeed'
import DigitalTwinPage from './components/DigitalTwinPage'
import SokoPage from './components/SokoPage'
import SokoWhatsAppAgentAdmin from './components/SokoWhatsAppAgentAdmin'
import EventsWhatsAppAgentAdmin from './components/EventsWhatsAppAgentAdmin'
import WhatsAppHelper from './components/WhatsAppHelper'
import LandlordDashboard from './components/LandlordDashboard'
import StudentAccommodationPanel from './components/StudentAccommodationPanel'
import AccommodationManagerDashboard from './components/AccommodationManagerDashboard'
import { GoogleMapsLogo, WhatsAppLogo } from './components/BrandLogos'
import { CHUKA_COURSE_DIRECTORY_URL, CHUKA_DEPARTMENTS, CHUKA_PROGRAMMES } from './data/chukaPrograms'
import './App.css'

const publicAsset = (filename) => `${import.meta.env.BASE_URL}${filename}`

function Brand({ compact = false }) {
  return (
    <div className={`brand-lockup${compact ? ' compact' : ''}`}>
      <img src={publicAsset('chukalogo.png')} alt="Chuka University crest" />
      <span>
        <strong>Chuka Comrades</strong>
        <small>Your campus. Your community.</small>
      </span>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.39 37.99 46.98 31.9 46.98 24.55Z"/>
      <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.45-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
    </svg>
  )
}

function NavIcon({ name }) {
  const icons = {
    community: <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3.5 20v-1.5A5.5 5.5 0 0 1 9 13h.5a5.5 5.5 0 0 1 5.5 5.5V20M15 14a4.5 4.5 0 0 1 5.5 4.4V20"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></>,
    events: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h6"/></>,
    tickets: <><path d="M4 5h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 1 1-1Z"/><path d="M13 8v2M13 14v2"/></>,
    organizer: <><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/></>,
    student: <><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c3.4 2.7 8.6 2.7 12 0v-5M22 9v6"/></>,
    sokoAgent: <WhatsAppLogo size={17} className="nav-icon-whatsapp"/>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9L16 20.5h-2.8l-.3-1.8a8 8 0 0 1-1.7-.7l-1.6.8-1.7-2.1 1.2-1.4a8 8 0 0 1-.2-1.8l-1.5-1V9.8l1.7-.5a8 8 0 0 1 .8-1.6L9 6l2-1.7 1.5 1.1a8 8 0 0 1 1.8-.1l1-1.5 2.7.8-.1 1.8a8 8 0 0 1 1.2 1.3l1.8-.1.8 2.7-1.5 1a8 8 0 0 1-.8 1.7Z"/></>,
  }
  return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

const STUDENT_API_URL = apiEndpoint(import.meta.env.VITE_STUDENT_API_URL, 'index.php')
const STUDENT_LEARNING_API_URL = apiEndpoint(import.meta.env.VITE_STUDENT_LEARNING_API_URL, 'learning.php')
const APP_ACCOUNT_API_URL = apiEndpoint(import.meta.env.VITE_APP_ACCOUNT_API_URL, 'account.php')
const LANDLORD_API_URL = apiEndpoint(import.meta.env.VITE_LANDLORD_API_URL, 'landlord.php')
const LANDLORD_ADMIN_API_URL = apiEndpoint(import.meta.env.VITE_LANDLORD_ADMIN_API_URL, 'landlord_admin.php')
const LANDLORD_HOSTELS_API_URL = apiEndpoint(import.meta.env.VITE_LANDLORD_HOSTELS_API_URL, 'landlord_hostels.php')
const LANDLORD_MANAGEMENT_API_URL = apiEndpoint(import.meta.env.VITE_LANDLORD_MANAGEMENT_API_URL, 'hostel_management.php')
const PUBLIC_HOSTELS_API_URL = apiEndpoint(import.meta.env.VITE_PUBLIC_HOSTELS_API_URL, 'hostel_public.php')

async function authenticatedApiFetch(url, options = {}) {
  const user = auth.currentUser
  if (!user) throw new Error('Please sign in again to continue.')
  const headers = new Headers(options.headers || {})
  let token = await user.getIdToken()
  headers.set('Authorization', `Bearer ${token}`)
  const sendRequest = async () => {
    try {
      return await fetch(url, { ...options, headers })
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error('The account service could not be reached. The laptop API must be running and GitHub Pages needs its public HTTPS address; localhost only works on the laptop.')
      }
      throw error
    }
  }
  let response = await sendRequest()
  if (response.status === 401 && auth.currentUser === user) {
    token = await user.getIdToken(true)
    headers.set('Authorization', `Bearer ${token}`)
    response = await sendRequest()
  }
  return response
}

async function accountRequest(method = 'GET', payload = null) {
  const response = await authenticatedApiFetch(APP_ACCOUNT_API_URL, { method, headers: payload ? { 'Content-Type': 'application/json' } : {}, ...(payload ? { body: JSON.stringify(payload) } : {}) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'Your account type could not be checked.')
  return result
}

async function landlordRequest(method = 'GET', payload = null) {
  const response = await authenticatedApiFetch(LANDLORD_API_URL, { method, headers: payload ? { 'Content-Type': 'application/json' } : {}, ...(payload ? { body: JSON.stringify(payload) } : {}) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The landlord portal could not complete that request.')
  return result
}

async function landlordAdminRequest(method = 'GET', payload = null, query = '') {
  const response = await authenticatedApiFetch(`${LANDLORD_ADMIN_API_URL}${query}`, { method, headers: payload ? { 'Content-Type': 'application/json' } : {}, ...(payload ? { body: JSON.stringify(payload) } : {}) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The accommodation manager portal could not complete that request.')
  return result
}

async function landlordHostelsRequest(method = 'GET', payload = null, query = '') {
  const response = await authenticatedApiFetch(`${LANDLORD_HOSTELS_API_URL}${query}`, { method, headers: payload ? { 'Content-Type': 'application/json' } : {}, ...(payload ? { body: JSON.stringify(payload) } : {}) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'Hostel listings could not be loaded.')
  return result
}

async function landlordManagementRequest(method = 'GET', payload = null, query = '') {
  const response = await authenticatedApiFetch(`${LANDLORD_MANAGEMENT_API_URL}${query}`, { method, headers: payload ? { 'Content-Type': 'application/json' } : {}, ...(payload ? { body: JSON.stringify(payload) } : {}) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The accommodation dashboard could not load its records.')
  return result
}

async function publicHostelsRequest() {
  const response = await authenticatedApiFetch(PUBLIC_HOSTELS_API_URL)
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'Published hostel listings could not be loaded.')
  return result
}

function HostelListingCard({ hostel, allowRequest = false }) {
  const photos = hostel.photos || []
  const photoTrack = useRef(null)
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const [requestOpen, setRequestOpen] = useState(false)
  const [requestRoomType, setRequestRoomType] = useState('')
  const [requestRoomNumber, setRequestRoomNumber] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const [groupRegistrationText, setGroupRegistrationText] = useState('')
  const [requestBusy, setRequestBusy] = useState(false)
  const [requestNotice, setRequestNotice] = useState('')
  const [requestError, setRequestError] = useState('')
  const hostelAmenities = Object.entries(hostel.amenities || {})
  const includedAmenities = hostelAmenities.filter(([, status]) => status === 'included')
  const extraAmenities = hostelAmenities.filter(([, status]) => status === 'extra')
  const unavailableAmenities = hostelAmenities.filter(([, status]) => status === 'none')
  const amenityLabels = { water: 'Water', electricity: 'Electricity', wifi: 'WiFi', security: 'Security', bed: 'Bed', chair: 'Chair', table: 'Table' }
  function viewAnotherPhoto() {
    const track = photoTrack.current
    if (!track || photos.length < 2) return
    const nextIndex = (activePhotoIndex + 1) % photos.length
    track.scrollTo({ left: nextIndex * track.clientWidth, behavior: 'smooth' })
    setActivePhotoIndex(nextIndex)
  }
  async function submitRoomRequest(event) {
    event.preventDefault()
    setRequestBusy(true); setRequestError(''); setRequestNotice('')
    try {
      const groupRegistrations = groupRegistrationText.split(/[\r\n,;]+/).map((value) => value.trim()).filter(Boolean)
      const result = await landlordManagementRequest('POST', { action: 'request_room', hostel_id: hostel.id, room_type: requestRoomType, room_number: requestRoomNumber, group_registrations: groupRegistrations, message: requestMessage })
      setRequestNotice(result.message || 'Your room request was sent to the landlord.')
      setRequestOpen(false)
    } catch (submitError) { setRequestError(submitError.message || 'Could not send this room request.') }
    finally { setRequestBusy(false) }
  }
  return <article className="public-hostel-card">
    <div className="public-hostel-gallery"><div className="public-hostel-photos" ref={photoTrack} onScroll={(event) => { const width = event.currentTarget.clientWidth; if (width) setActivePhotoIndex(Math.round(event.currentTarget.scrollLeft / width)) }}>{photos.length ? photos.map((photo, index) => <img key={photo.id || photo.name} src={photo.url} alt={`${hostel.hostel_name} accommodation photo ${index + 1}`} loading="lazy"/>) : <div className="public-hostel-photo-empty"><span>⌂</span><small>Hostel photo coming soon</small></div>}</div>{photos.length > 1 && <button className="public-hostel-next-photo" type="button" onClick={viewAnotherPhoto} aria-label={`View another image of ${hostel.hostel_name}`}><span aria-hidden="true">▧</span> View another image <small>{activePhotoIndex + 1} / {photos.length}</small></button>}</div>
    <div className="public-hostel-content"><div className="public-hostel-title"><div><span className="event-category">CHUKA COMRADES HOSTEL</span><h3>{hostel.hostel_name}</h3><p>{hostel.area} · Near {hostel.landmark}</p></div>{hostel.walking_minutes > 0 && <span className="hostel-walk-time"><span className="hostel-walking-person" aria-hidden="true">🚶</span>{hostel.walking_minutes} min walk</span>}</div>
      {hostel.description && <p className="public-hostel-description">{hostel.description}</p>}
      <div className="public-hostel-rooms">{(hostel.rooms || []).map((room, index) => <div key={`${room.type}-${index}`}><span className="room-type-name">{room.type}</span><strong>KSh {Number(room.rent_kes || 0).toLocaleString()} <small>/ {room.period}</small></strong><span className="room-type-deposit">Deposit: {Number(room.deposit_kes ?? hostel.deposit_kes ?? 0) > 0 ? `KSh ${Number(room.deposit_kes ?? hostel.deposit_kes).toLocaleString()}` : 'Not listed'}</span><span className={`room-availability-count${Number(room.available_rooms) === 0 ? ' sold-out' : ''}`}><b>{Number(room.available_rooms || 0)}</b><span>{Number(room.available_rooms) === 1 ? 'room available' : 'rooms available'}</span></span><small className="room-total-count">of {Number(room.total_rooms || 0)} total rooms</small>{Array.isArray(room.available_room_labels) && <details className="public-room-inventory"><summary>View available room numbers</summary>{room.available_room_labels.length ? <div>{room.available_room_labels.map((item) => <span key={item.room_number}>{item.room_number}{item.spaces_available > 1 ? ` · ${item.spaces_available} spaces` : ''}</span>)}</div> : <p>No room numbers are currently available for this type.</p>}</details>}</div>)}</div>
      <section className="public-hostel-amenities"><h4>Facilities &amp; what’s provided</h4><div className="public-hostel-amenity-group"><strong>Included in rent</strong>{includedAmenities.length ? <div>{includedAmenities.map(([key]) => <span className="amenity-included" key={key}><b aria-hidden="true">✓</b>{amenityLabels[key] || key}</span>)}</div> : <small>None listed</small>}</div><div className="public-hostel-amenity-group"><strong>Available at extra cost</strong>{extraAmenities.length ? <div>{extraAmenities.map(([key]) => <span className="amenity-extra" key={key}><b aria-hidden="true">＋</b>{amenityLabels[key] || key}</span>)}</div> : <small>None listed</small>}</div>{unavailableAmenities.length > 0 && <div className="public-hostel-amenity-group"><strong>Not provided</strong><div>{unavailableAmenities.map(([key]) => <span className="amenity-unavailable" key={key}>{amenityLabels[key] || key}</span>)}</div></div>}</section>
      <div className="public-hostel-actions"><a className="hostel-maps-link" href={hostel.location_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${hostel.hostel_name} in Google Maps`}><GoogleMapsLogo size={23} className="hostel-maps-mark"/><strong>Google Maps</strong><span aria-hidden="true">↗</span></a>{hostel.phone && <a className="primary-button hostel-contact-link" href={`tel:${hostel.phone}`}>Contact landlord</a>}{allowRequest && <button className="outline-button hostel-request-button" type="button" onClick={() => { setRequestOpen((open) => !open); setRequestError(''); setRequestNotice('') }}>{requestOpen ? 'Close request' : 'Request a room'}</button>}</div>
      {requestNotice && <p className="hostel-request-notice" role="status">{requestNotice}</p>}
      {requestOpen && <form className="hostel-request-form" onSubmit={submitRoomRequest}><strong>Request a room at {hostel.hostel_name}</strong><label>Room type<select required value={requestRoomType} onChange={(event) => { setRequestRoomType(event.target.value); setRequestRoomNumber('') }}><option value="">Choose a room type</option>{(hostel.rooms || []).filter((room) => Number(room.available_rooms) > 0 && Array.isArray(room.available_room_labels)).map((room, index) => <option value={room.type} key={`${room.type}-${index}`}>{room.type} · {Number(room.available_rooms)} rooms available · KSh {Number(room.rent_kes || 0).toLocaleString()}/{room.period} · Deposit {Number(room.deposit_kes ?? hostel.deposit_kes ?? 0) ? `KSh ${Number(room.deposit_kes ?? hostel.deposit_kes).toLocaleString()}` : 'not listed'}{Number(room.sharing_capacity) > 1 ? ` · up to ${room.sharing_capacity} sharing` : ''}</option>)}</select></label>{requestRoomType && <label>Exact room<select required value={requestRoomNumber} onChange={(event) => setRequestRoomNumber(event.target.value)}><option value="">Choose an available room number</option>{(hostel.rooms || []).find((room) => room.type === requestRoomType)?.available_room_labels?.map((item) => <option key={item.room_number} value={item.room_number}>{item.room_number} · {item.spaces_available} space{item.spaces_available === 1 ? '' : 's'} open</option>)}</select></label>}<label>Roommates’ registration numbers (optional)<textarea rows="2" value={groupRegistrationText} onChange={(event) => setGroupRegistrationText(event.target.value)} placeholder="One registration number per line"/><small>Each roommate must accept the invitation. The group must fit in the selected room.</small></label><label>Note to landlord (optional)<textarea maxLength="1200" rows="2" value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} placeholder="When you expect to move in or a question about the room"/></label>{requestError && <p className="hostel-request-error" role="alert">{requestError}</p>}<button className="primary-button" disabled={requestBusy || !requestRoomType || !requestRoomNumber}>{requestBusy ? 'Sending request…' : 'Send room request'}</button></form>}
    </div>
    <aside className="public-hostel-side-info"><section className="public-hostel-house-rules"><h4>House rules</h4><p>{hostel.house_rules || 'No house rules have been added yet.'}</p></section></aside>
  </article>
}

function HostelBrowse({ hostels, loading, error, onRetry }) {
  return <section className="public-hostels-browser"><div className="public-hostels-heading"><div><span className="eyebrow">CHUKA COMRADES ACCOMMODATION</span><h2>Hostels near Chuka University</h2><p>Browse current listings from verified landlords. Check room availability and contact the landlord directly.</p></div><button className="outline-button" type="button" onClick={onRetry} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh listings'}</button></div>
    {error && <div className="hub-empty-card public-hostels-error"><h3>Listings could not load</h3><p>{error}</p><button type="button" className="primary-button" onClick={onRetry}>Try again</button></div>}
    {loading && hostels.length === 0 ? <p className="hub-empty">Loading verified hostel listings…</p> : !error && hostels.length === 0 ? <div className="hub-empty-card"><span className="hub-empty-icon">⌂</span><h3>No hostels listed yet</h3><p>Verified landlord listings will appear here once published.</p></div> : <div className="public-hostel-grid">{hostels.map((hostel) => <HostelListingCard key={hostel.id} hostel={hostel} allowRequest/>)}</div>}
  </section>
}

function encodeUpload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, mime: file.type, data: String(reader.result).split(',')[1] || '' })
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`))
    reader.readAsDataURL(file)
  })
}

async function encodeClubImage(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file.')
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  let scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height))
  let blob
  for (let attempt = 0; attempt < 6; attempt += 1) {
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82))
    if (blob && blob.size <= 350000) break
    scale *= 0.78
  }
  bitmap.close()
  if (!blob || blob.size > 480000) throw new Error('This image is too large after resizing. Choose a smaller image.')
  return encodeUpload(new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' }))
}

function clubImageSource(value) {
  if (typeof value !== 'string' || !value) return ''
  try {
    const url = new URL(value)
    if (url.hostname === 'drive.google.com') {
      const fileId = url.searchParams.get('id') || url.pathname.match(/\/d\/([^/]+)/)?.[1]
      if (fileId) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200`
    }
  } catch {
    return value
  }
  return value
}

const CLUB_SOCIAL_PLATFORMS = ['WhatsApp', 'Instagram', 'Facebook', 'TikTok', 'Telegram', 'YouTube', 'X', 'Website']

function ClubSocialLinksEditor({ links, onChange }) {
  return <div className="club-social-editor"><div className="club-edit-leaders-heading"><div><strong>Social media &amp; group links</strong><small>Add links students can follow or join.</small></div><button type="button" className="outline-button" onClick={() => onChange([...links, { platform: 'WhatsApp', url: '' }])} disabled={links.length >= 12}>Add link</button></div>{links.length ? links.map((link, index) => <div className="club-social-editor-row" key={`${link.platform}-${index}`}><label>Platform<select value={link.platform} onChange={(event) => onChange(links.map((item, itemIndex) => itemIndex === index ? { ...item, platform: event.target.value } : item))}>{CLUB_SOCIAL_PLATFORMS.map((platform) => <option key={platform} value={platform}>{platform}</option>)}</select></label><label>Group or profile URL<input type="url" maxLength={500} value={link.url} onChange={(event) => onChange(links.map((item, itemIndex) => itemIndex === index ? { ...item, url: event.target.value } : item))} placeholder="https://…"/></label><button type="button" className="student-save-link" onClick={() => onChange(links.filter((_, itemIndex) => itemIndex !== index))}>Remove</button></div>) : <p className="member-visibility-note">No social links added yet.</p>}</div>
}

async function studentAccountRequest(method, body, query = '') {
  const response = await authenticatedApiFetch(`${STUDENT_API_URL}${query}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.error || 'The local student account service could not complete that request.')
  }
  return result
}

async function classWorkspaceRequest(method = 'GET', { query = '', action = '', payload = {}, file = null, fileField = 'material' } = {}) {
  const headers = {}
  let body
  if (method === 'POST' && file) {
    body = new FormData()
    Object.entries({ action, ...payload }).forEach(([key, value]) => { if (value !== null && value !== undefined) body.append(key, value) })
    body.append(fileField, file)
  } else if (method === 'POST') {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify({ action, ...payload })
  }
  const response = await authenticatedApiFetch(`${STUDENT_LEARNING_API_URL}${query}`, { method, headers, ...(body ? { body } : {}) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The class workspace could not complete that request.')
  return result
}

function embedVideoUrl(value) {
  try {
    const url = new URL(value)
    if (url.hostname === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      const id = url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts)\/([^/]+)/)?.[1]
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : ''
    }
  } catch { return '' }
  return ''
}

function nextClassTime(entries, now) {
  if (!entries.length) return null
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long' }).formatToParts(now).map((part) => [part.type, part.value]))
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const todayIndex = weekdays.indexOf(parts.weekday)
  const date = `${parts.year}-${parts.month}-${parts.day}`
  const candidates = entries.map((entry) => {
    let dayOffset
    if (entry.lesson_date) {
      const classDate = new Date(`${entry.lesson_date}T00:00:00Z`)
      const today = new Date(`${date}T00:00:00Z`)
      dayOffset = Math.round((classDate - today) / 86400000)
      if (dayOffset < 0) return null
    } else {
      dayOffset = (weekdays.indexOf(entry.day_of_week) - todayIndex + 7) % 7
    }
    const targetDate = new Date(`${date}T00:00:00Z`)
    targetDate.setUTCDate(targetDate.getUTCDate() + dayOffset)
    let target = new Date(`${targetDate.toISOString().slice(0, 10)}T${String(entry.start_time).slice(0, 8)}+03:00`)
    if (!entry.lesson_date && target <= now) target = new Date(target.getTime() + 7 * 86400000)
    return target > now ? { entry, target } : null
  }).filter(Boolean).sort((a, b) => a.target - b.target)
  return candidates[0] || null
}

function formatClassDate(value) {
  const raw = String(value).replace(' ', 'T')
  const date = new Date(raw.endsWith('Z') ? raw : `${raw}Z`)
  if (Number.isNaN(date.getTime())) return 'Date to be announced'
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' }).format(date)
}

const EVENTS_API_URL = apiEndpoint(import.meta.env.VITE_EVENTS_API_URL, 'events.php')
const EVENTS_PAYMENTS_API_URL = apiEndpoint(import.meta.env.VITE_EVENTS_PAYMENTS_API_URL, 'events_payments.php')
const YOUTUBE_API_URL = apiEndpoint(import.meta.env.VITE_YOUTUBE_API_URL, 'youtube.php')

async function searchLearningVideos(query) {
  const response = await authenticatedApiFetch(`${YOUTUBE_API_URL}?q=${encodeURIComponent(query)}`)
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'YouTube search could not be completed.')
  return result.videos || []
}

async function eventHubRequest(action, payload = {}) {
  const response = await authenticatedApiFetch(EVENTS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The Events & Clubs service could not complete that request.')
  return result
}

async function eventPaymentRequest(action, payload = {}) {
  const response = await authenticatedApiFetch(EVENTS_PAYMENTS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The Events payment could not be completed.')
  return result
}

function eventDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date to be announced'
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' }).format(date)
}

function eventCountdown(value) {
  const target = new Date(value).getTime()
  if (!Number.isFinite(target)) return 'Date to be announced'
  const distance = target - Date.now()
  if (distance <= 0) return 'Event started'
  const days = Math.floor(distance / 86400000)
  const hours = Math.floor((distance % 86400000) / 3600000)
  const minutes = Math.floor((distance % 3600000) / 60000)
  return days > 0 ? `Starts in ${days}d ${hours}h` : `Starts in ${hours}h ${minutes}m`
}

function EventCountdown({ startAt }) {
  const [label, setLabel] = useState(() => eventCountdown(startAt))
  useEffect(() => {
    const timer = window.setInterval(() => setLabel(eventCountdown(startAt)), 60000)
    return () => window.clearInterval(timer)
  }, [startAt])
  return <small className="event-countdown">{label}</small>
}

function eventShareUrl(event, referralCode = '') {
  const url = new URL(window.location.href)
  if (referralCode) url.searchParams.set('event-ref', referralCode)
  url.hash = `event-${event.id}`
  return url.toString()
}

function eventDateTimeInput(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function parseJsonArray(value) {
  try {
    const items = Array.isArray(value) ? value : JSON.parse(value || '[]')
    return Array.isArray(items) ? items : []
  } catch { return [] }
}

function TicketQr({ value }) {
  const [image, setImage] = useState('')
  useEffect(() => {
    let current = true
    if (value) import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(value, { width: 180, margin: 1, color: { dark: '#173d27', light: '#ffffff' } })).then((url) => { if (current) setImage(url) }).catch(() => {})
    return () => { current = false }
  }, [value])
  return image ? <img className="ticket-qr" src={image} alt="Ticket QR code"/> : <span className="ticket-qr-placeholder" aria-label="Loading ticket QR code" />
}

function TicketQrScanner({ enabled, onScan }) {
  const videoRef = useRef(null)
  const onScanRef = useRef(onScan)
  const lastValueRef = useRef('')
  const [cameraError, setCameraError] = useState('')

  useEffect(() => { onScanRef.current = onScan }, [onScan])

  useEffect(() => {
    if (!enabled) {
      setCameraError('')
      return undefined
    }
    let cancelled = false
    let stream
    let timer
    let detecting = false
    async function startCamera() {
      const Detector = window.BarcodeDetector
      if (!Detector) throw new Error('This browser cannot scan QR codes from the camera. Enter the ticket code below.')
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost. Enter the ticket code below.')
      const formats = await Detector.getSupportedFormats?.()
      if (formats && !formats.includes('qr_code')) throw new Error('QR scanning is unavailable in this browser. Enter the ticket code below.')
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return }
      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play()
      const detector = new Detector({ formats: ['qr_code'] })
      timer = window.setInterval(async () => {
        if (detecting || cancelled || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
        detecting = true
        try {
          const codes = await detector.detect(video)
          const value = codes.find((code) => code.rawValue)?.rawValue?.trim()
          if (value && value !== lastValueRef.current) {
            lastValueRef.current = value
            onScanRef.current(value)
          }
          if (!value) lastValueRef.current = ''
        } catch {
          setCameraError('Could not read that QR code. Hold the ticket steady in the camera frame.')
        } finally { detecting = false }
      }, 350)
      setCameraError('')
    }
    startCamera().catch((error) => {
      if (!cancelled) setCameraError(error.name === 'NotAllowedError' ? 'Allow camera access to scan tickets, or enter the printed ticket code below.' : error.message || 'Could not start the ticket scanner.')
    })
    return () => {
      cancelled = true
      window.clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
      if (videoRef.current) videoRef.current.srcObject = null
    }
  }, [enabled])

  if (!enabled) return null
  return <div className={`ticket-scanner-camera${cameraError ? ' has-error' : ''}`}><video ref={videoRef} playsInline muted aria-label="Ticket QR scanner camera"/>{cameraError ? <p role="status">{cameraError}</p> : <span>Hold the ticket QR code inside the camera frame.</span>}</div>
}

function loadTicketCanvasImage(source) {
  return new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = source
  })
}

function eventShareText(event) {
  const tiers = parseJsonArray(event.ticketTypes)
  const ticketOptions = tiers.length
    ? tiers.map((tier) => `${tier.name || 'Ticket'}: ${Number(tier.priceKes || 0) > 0 ? `KSh ${Number(tier.priceKes).toLocaleString()}` : 'Free'}`).join(' · ')
    : `${event.ticketType || 'Regular'}: ${Number(event.ticketPriceKes || 0) > 0 ? `KSh ${Number(event.ticketPriceKes).toLocaleString()}` : 'Free'}`
  return [
    event.title || 'Chuka Comrades event',
    event.description ? event.description.slice(0, 280) : '',
    `When: ${eventDate(event.startAt)}`,
    `Where: ${event.venue || 'Venue to be announced'}`,
    `Tickets: ${ticketOptions}`,
    `Event details: ${eventShareUrl(event)}`,
  ].filter(Boolean).join('\n')
}

async function buildEventSharePoster(event) {
  const posterUrl = event.imageUrl ? clubImageSource(event.imageUrl) : '/events-logo.jpg'
  const poster = await loadTicketCanvasImage(posterUrl) || await loadTicketCanvasImage('/events-logo.jpg')
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not prepare the event poster.')
  if (poster) {
    const scale = Math.max(canvas.width / poster.width, canvas.height / poster.height)
    const width = poster.width * scale
    const height = poster.height * scale
    context.drawImage(poster, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
  } else {
    const background = context.createLinearGradient(0, 0, canvas.width, canvas.height)
    background.addColorStop(0, '#173d27')
    background.addColorStop(1, '#132844')
    context.fillStyle = background
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  const overlay = context.createLinearGradient(0, 0, canvas.width, 0)
  overlay.addColorStop(0, 'rgba(9, 31, 24, .94)')
  overlay.addColorStop(.68, 'rgba(9, 31, 24, .74)')
  overlay.addColorStop(1, 'rgba(9, 31, 24, .30)')
  context.fillStyle = overlay
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#c2efd0'
  context.font = '700 21px Arial, sans-serif'
  context.fillText('CHUKA COMRADES  ·  CAMPUS EVENTS', 58, 68)
  context.fillStyle = '#fff'
  context.font = '700 52px Arial, sans-serif'
  const title = event.title || 'Campus event'
  context.fillText(title.length > 32 ? `${title.slice(0, 31)}…` : title, 58, 178, 1060)
  context.fillStyle = 'rgba(255,255,255,.90)'
  context.font = '400 27px Arial, sans-serif'
  context.fillText(eventDate(event.startAt), 58, 240, 1040)
  context.fillText(event.venue || 'Venue to be announced', 58, 286, 1040)
  const tiers = parseJsonArray(event.ticketTypes)
  const prices = tiers.length
    ? tiers.slice(0, 3).map((tier) => `${tier.name || 'Ticket'} · ${Number(tier.priceKes || 0) > 0 ? `KSh ${Number(tier.priceKes).toLocaleString()}` : 'Free'}`).join('   |   ')
    : `${event.ticketType || 'Regular'} · ${Number(event.ticketPriceKes || 0) > 0 ? `KSh ${Number(event.ticketPriceKes).toLocaleString()}` : 'Free'}`
  context.fillStyle = '#c2efd0'
  context.font = '700 23px Arial, sans-serif'
  context.fillText(prices, 58, 354, 1050)
  context.fillStyle = '#fff'
  context.font = '700 22px Arial, sans-serif'
  context.fillText('View event and tickets', 58, 554)
  context.fillStyle = 'rgba(255,255,255,.78)'
  context.font = '600 18px Arial, sans-serif'
  context.fillText('chuka comrades', 58, 592)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The event poster could not be prepared for sharing.')
  const name = (event.title || 'chuka-event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return new File([blob], `${name || 'chuka-event'}-poster.png`, { type: 'image/png' })
}

async function downloadAdmissionTicket(ticket, posterUrl) {
  const { default: QRCode } = await import('qrcode')
  const qrImage = await loadTicketCanvasImage(await QRCode.toDataURL(ticket.qrToken, { width: 360, margin: 1, color: { dark: '#173d27', light: '#ffffff' } }))
  if (!qrImage) throw new Error('The ticket QR code could not be prepared. Try again.')
  let poster = posterUrl ? await loadTicketCanvasImage(posterUrl) : null
  if (!poster) poster = await loadTicketCanvasImage('/events-logo.jpg')

  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = 760
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not prepare the ticket image.')
  if (poster) {
    const scale = Math.max(canvas.width / poster.width, canvas.height / poster.height)
    const width = poster.width * scale
    const height = poster.height * scale
    context.drawImage(poster, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
  } else {
    const fallback = context.createLinearGradient(0, 0, canvas.width, canvas.height)
    fallback.addColorStop(0, '#183e2a')
    fallback.addColorStop(1, '#132844')
    context.fillStyle = fallback
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  const shade = context.createLinearGradient(0, 0, canvas.width, 0)
  shade.addColorStop(0, 'rgba(9, 31, 24, .92)')
  shade.addColorStop(.62, 'rgba(9, 31, 24, .76)')
  shade.addColorStop(1, 'rgba(9, 31, 24, .53)')
  context.fillStyle = shade
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#a9e0bf'
  context.font = '700 23px Arial, sans-serif'
  context.fillText('CHUKA COMRADES  ·  ADMISSION TICKET', 68, 64)
  context.fillStyle = '#fff'
  context.font = '700 55px Arial, sans-serif'
  const title = ticket.eventTitle || 'Campus event'
  context.fillText(title.length > 34 ? `${title.slice(0, 33)}…` : title, 68, 155, 1240)
  context.fillStyle = 'rgba(255,255,255,.76)'
  context.font = '400 25px Arial, sans-serif'
  context.fillText(eventDate(ticket.startAt), 68, 205, 1230)
  context.fillText(ticket.venue || 'Venue to be announced', 68, 248, 1230)
  context.fillStyle = '#a9e0bf'
  context.font = '700 18px Arial, sans-serif'
  context.fillText('ADMITTED TO', 68, 328)
  context.fillStyle = '#fff'
  context.font = '700 39px Arial, sans-serif'
  context.fillText(ticket.fullName || 'Chuka Comrade', 68, 378, 1240)
  context.fillStyle = 'rgba(255,255,255,.9)'
  context.font = '600 21px Arial, sans-serif'
  const ticketType = `${ticket.ticketType || 'General Admission'}  ·  ${Number(ticket.priceKes || 0) > 0 ? `KSh ${Number(ticket.priceKes).toLocaleString()}` : 'Free'}`
  context.fillText(ticketType, 68, 422, 1230)
  context.fillStyle = 'rgba(255,255,255,.72)'
  context.font = '600 17px Arial, sans-serif'
  context.fillText(`TICKET CODE  ${ticket.ticketCode || ''}`, 68, 690)
  context.strokeStyle = 'rgba(255,255,255,.48)'
  context.setLineDash([7, 8])
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(1374, 46)
  context.lineTo(1374, 714)
  context.stroke()
  context.setLineDash([])
  context.fillStyle = '#fff'
  context.beginPath()
  context.roundRect(1410, 147, 330, 420, 24)
  context.fill()
  context.drawImage(qrImage, 1445, 182, 260, 260)
  context.fillStyle = '#183e2a'
  context.font = '700 18px Arial, sans-serif'
  context.textAlign = 'center'
  context.fillText('SCAN AT THE ENTRANCE', 1575, 500)
  context.textAlign = 'left'

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The ticket image could not be downloaded. Try again.')
  const link = document.createElement('a')
  const fileName = (ticket.eventTitle || 'chuka-event-ticket').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  link.download = `${fileName || 'chuka-event-ticket'}-${ticket.ticketCode || 'ticket'}.png`
  link.href = URL.createObjectURL(blob)
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function App() {
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [firebaseReady, setFirebaseReady] = useState(false)
  const [screen, setScreen] = useState('signin')
  const [mode, setMode] = useState('signin')
  const [authAccountType, setAuthAccountType] = useState('user')
  const pendingAccountTypeRef = useRef('user')
  const pendingAuthModeRef = useRef('signin')
  const managerPortalRequestedRef = useRef(false)
  const [managerPortalLogin, setManagerPortalLogin] = useState(false)
  const [appAccountType, setAppAccountType] = useState('user')
  const [isAccommodationManager, setIsAccommodationManager] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [linkPassword, setLinkPassword] = useState('')
  const [confirmLinkPassword, setConfirmLinkPassword] = useState('')
  const [passwordLinked, setPasswordLinked] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [profile, setProfile] = useState({ fullName: '', phone: '', registrationNumber: '', department: '', course: '', yearOfStudy: '', semester: '', whatsappNumber: '', accountType: 'student' })
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [profileSaved, setProfileSaved] = useState(false)
  const [landlordApplication, setLandlordApplication] = useState(null)
  const [landlordProfile, setLandlordProfile] = useState({ fullName: '', email: '', phone: '', whatsappNumber: '', avatarUrl: '' })
  const [landlordProfileOpen, setLandlordProfileOpen] = useState(false)
  const [landlordProfileFile, setLandlordProfileFile] = useState(null)
  const [landlordProfilePhotoPreview, setLandlordProfilePhotoPreview] = useState('')
  const [landlordProfileBusy, setLandlordProfileBusy] = useState(false)
  const [landlordForm, setLandlordForm] = useState({ phone: '', hostelName: '', area: '', landmark: '', locationUrl: '' })
  const [landlordIdFile, setLandlordIdFile] = useState(null)
  const [landlordProofFile, setLandlordProofFile] = useState(null)
  const [landlordSubmitting, setLandlordSubmitting] = useState(false)
  const [landlordHostels, setLandlordHostels] = useState([])
  const [landlordHostelsLoading, setLandlordHostelsLoading] = useState(false)
  const [landlordDashboard, setLandlordDashboard] = useState(null)
  const [landlordDashboardLoading, setLandlordDashboardLoading] = useState(false)
  const [landlordDashboardError, setLandlordDashboardError] = useState('')
  const [landlordDashboardNotice, setLandlordDashboardNotice] = useState('')
  const [landlordDashboardBusy, setLandlordDashboardBusy] = useState(false)
  const [landlordHostelBusy, setLandlordHostelBusy] = useState(false)
  const [landlordHostelEditor, setLandlordHostelEditor] = useState(null)
  const [landlordHostelPhotos, setLandlordHostelPhotos] = useState([])
  const [landlordPreviewOpen, setLandlordPreviewOpen] = useState(false)
  const [landlordPreviewPhotoUrls, setLandlordPreviewPhotoUrls] = useState({})
  const [publicHostels, setPublicHostels] = useState([])
  const [publicHostelsLoading, setPublicHostelsLoading] = useState(false)
  const [publicHostelsError, setPublicHostelsError] = useState('')
  const [landlordApplications, setLandlordApplications] = useState([])
  const [landlordQueueFilter, setLandlordQueueFilter] = useState('pending')
  const [landlordQueueLoading, setLandlordQueueLoading] = useState(false)
  const [landlordQueueError, setLandlordQueueError] = useState('')
  const [landlordQueueNotice, setLandlordQueueNotice] = useState('')
  const [landlordReviewNotes, setLandlordReviewNotes] = useState({})
  const [landlordReviewBusy, setLandlordReviewBusy] = useState(false)
  const [hubEvents, setHubEvents] = useState([])
  const [selectedEventId, setSelectedEventId] = useState('')
  const [organizerCheckInEventId, setOrganizerCheckInEventId] = useState('')
  const [organizerScannerOpen, setOrganizerScannerOpen] = useState(false)
  const [ticketCheckInInput, setTicketCheckInInput] = useState('')
  const [ticketCheckInBusy, setTicketCheckInBusy] = useState(false)
  const [ticketScanResult, setTicketScanResult] = useState(null)
  const [hubOrganizations, setHubOrganizations] = useState([])
  const [organizationSearch, setOrganizationSearch] = useState('')
  const [organizationView, setOrganizationView] = useState('all')
  const [hubTickets, setHubTickets] = useState([])
  const [printingTicketId, setPrintingTicketId] = useState('')
  const [downloadingTicketId, setDownloadingTicketId] = useState('')
  const [myOrganizations, setMyOrganizations] = useState([])
  const [clubInvitations, setClubInvitations] = useState([])
  const [clubMemberPermissionDraft, setClubMemberPermissionDraft] = useState({})
  const [selectedClubId, setSelectedClubId] = useState('')
  const [publicClubId, setPublicClubId] = useState('')
  const [clubPostText, setClubPostText] = useState('')
  const [clubPostImageFile, setClubPostImageFile] = useState(null)
  const [clubPostImagePreview, setClubPostImagePreview] = useState('')
  const [clubEditForm, setClubEditForm] = useState({ name: '', type: 'club', description: '', contactEmail: '', contactPhone: '', socialLinks: [], logoFile: null, logoPreview: '', leaders: [] })
  const [clubLandingAutoOpened, setClubLandingAutoOpened] = useState(false)
  const [organizerRequest, setOrganizerRequest] = useState(null)
  const [eventHubError, setEventHubError] = useState('')
  const [eventHubLoading, setEventHubLoading] = useState(false)
  const [eventHubNotice, setEventHubNotice] = useState('')
  const [canReviewEventHub, setCanReviewEventHub] = useState(false)
  const [adminQueue, setAdminQueue] = useState({ organizerRequests: [], events: [] })
  const [organizerForm, setOrganizerForm] = useState({ organizationName: '', organizationType: 'club', description: '', logoFile: null, logoPreview: '', leaders: [{ name: '', email: '', position: '', photoFile: null, photoPreview: '' }] })
  const [eventForm, setEventForm] = useState({ organizationId: '', title: '', description: '', category: 'Campus', startAt: '', endAt: '', venue: '', capacity: '100', contactEmail: '', contactPhone: '', referralsEnabled: false, referralRewardMode: 'fixed', referralRewardValue: '', settlementBankCode: '', settlementAccountNumber: '', ticketType: 'Regular', ticketPricing: 'free', ticketPriceKes: '', ticketInclusions: '', paymentMethod: 'mpesa_phone', paymentDetails: '', ticketTypes: [{ id: '', name: 'Regular', priceKes: '0', pricingMode: 'free', capacity: '100', inclusions: '', paymentMethod: 'mpesa_phone', paymentDetails: '', paymentInstructions: '' }] })
  const [eventBanks, setEventBanks] = useState([])
  const [personalPayoutConfigured, setPersonalPayoutConfigured] = useState(false)
  const [eventPosterFile, setEventPosterFile] = useState(null)
  const [eventPosterPreview, setEventPosterPreview] = useState('')
  const [editingEventId, setEditingEventId] = useState('')
  const [paymentReferences, setPaymentReferences] = useState({})
  const [eventReferralLinks, setEventReferralLinks] = useState({})
  const [referralPayoutInputs, setReferralPayoutInputs] = useState({})
  const [pendingEventFee, setPendingEventFee] = useState(null)
  const [unpaidEventFees, setUnpaidEventFees] = useState([])
  const paymentCallbackHandled = useRef(false)
  const [eventHubBusy, setEventHubBusy] = useState(false)
  const [studentModule, setStudentModule] = useState('overview')
  const [classWorkspace, setClassWorkspace] = useState({ units: [], timetable: [], tasks: [], materials: [], pending_materials: [], schedule_changes: [], can_manage: false, scope: null })
  const [classWorkspaceLoading, setClassWorkspaceLoading] = useState(false)
  const [classWorkspaceBusy, setClassWorkspaceBusy] = useState(false)
  const [classWorkspaceError, setClassWorkspaceError] = useState('')
  const [selectedUnitId, setSelectedUnitId] = useState(null)
  const [unitSection, setUnitSection] = useState('assignments')
  const [unitForm, setUnitForm] = useState({ name: '', code: '', lecturer: '', description: '' })
  const [timetableForm, setTimetableForm] = useState({ entryId: '', unitId: '', day: 'Monday', date: '', start: '', end: '', venue: '', changeMessage: '' })
  const [taskForm, setTaskForm] = useState({ unitId: '', type: 'assignment', title: '', topic: '', dueAt: '', instructions: '', submissionMethod: 'physical', submissionDetails: '' })
  const [materialForm, setMaterialForm] = useState({ unitId: '', category: 'notes', title: '', description: '', sourceUrl: '' })
  const [materialFile, setMaterialFile] = useState(null)
  const [wikiQuery, setWikiQuery] = useState('')
  const [wikiResults, setWikiResults] = useState([])
  const [wikiLoading, setWikiLoading] = useState(false)
  const [youtubeQuery, setYoutubeQuery] = useState('')
  const [youtubeResults, setYoutubeResults] = useState([])
  const [youtubeSelected, setYoutubeSelected] = useState(null)
  const [youtubeLoading, setYoutubeLoading] = useState(false)
  const [youtubeError, setYoutubeError] = useState('')
  const [libraryQuery, setLibraryQuery] = useState('')
  const [libraryCategory, setLibraryCategory] = useState('')
  const [libraryResults, setLibraryResults] = useState([])
  const [librarySelectedVideo, setLibrarySelectedVideo] = useState(null)
  const [libraryLoading, setLibraryLoading] = useState(false)
  const [libraryError, setLibraryError] = useState('')
  const [classClock, setClassClock] = useState(() => new Date())
  const [officialPortalSaved, setOfficialPortalSaved] = useState(() => window.localStorage.getItem('chuka-comrades-official-portal-saved') === 'true')

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user)
      setFirebaseReady(true)
    }, () => setFirebaseReady(true))
    return unsubscribe
  }, [])

  const activeUser = firebaseUser
    ? { provider: 'firebase', id: firebaseUser.uid, email: firebaseUser.email, name: firebaseUser.displayName, photo: firebaseUser.photoURL }
    : null
  const isSokoAgentAdmin = firebaseUser?.email?.trim().toLowerCase() === 'sidneywafula30@gmail.com'

  useEffect(() => {
    let cancelled = false
    async function loadProfile() {
      if (!firebaseReady) return
      if (!firebaseUser) {
        setScreen('signin')
        setClubLandingAutoOpened(false)
        setSelectedClubId('')
        setClubPostText('')
        setProfileSaved(false)
        setAppAccountType('user')
        setIsAccommodationManager(false)
        setLandlordApplication(null)
        setLandlordProfile({ fullName: '', email: '', phone: '', whatsappNumber: '', avatarUrl: '' })
        setLandlordProfileOpen(false)
        setLandlordProfileFile(null)
        setLandlordProfilePhotoPreview('')
        setProfile({ fullName: '', phone: '', registrationNumber: '', department: '', course: '', yearOfStudy: '', semester: '', whatsappNumber: '', accountType: 'student' })
        return
      }
      setScreen('loading')
      let data = null
      let profileError = null
      try {
        const accountResult = await accountRequest('GET')
        let account = accountResult.account
        let managerAccess = accountResult.is_accommodation_manager === true
        if (!account) {
          const requestedType = pendingAccountTypeRef.current
          const createdAccount = await accountRequest('POST', { account_type: requestedType, full_name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Chuka Comrades user' })
          account = createdAccount.account
          managerAccess = createdAccount.is_accommodation_manager === true
        } else if (account.account_type !== pendingAccountTypeRef.current) {
          throw new Error(`This email is registered as a ${account.account_type} account. Switch the sign-in type to ${account.account_type === 'landlord' ? 'Landlord' : 'Community user'} to continue.`)
        }
        setAppAccountType(account?.account_type || 'user')
        setIsAccommodationManager(managerAccess)
        if (managerPortalRequestedRef.current) {
          if (!managerAccess || account?.account_type !== 'user') {
            throw new Error('This account is not authorized for the Student Accommodation Manager portal. Sign in with an authorized manager account.')
          }
          setScreen('landlordManager')
          managerPortalRequestedRef.current = false
          return
        }
        if (account?.account_type === 'landlord') {
          const result = await landlordRequest('GET')
          if (cancelled) return
          setLandlordApplication(result.application || null)
          setLandlordProfile({
            fullName: result.profile?.full_name || account.full_name || firebaseUser.displayName || '',
            email: result.profile?.email || firebaseUser.email || '',
            phone: result.profile?.phone || result.application?.phone || '',
            whatsappNumber: result.profile?.whatsapp_number || '',
            avatarUrl: result.profile?.avatar_url || firebaseUser.photoURL || '',
          })
          setLandlordProfilePhotoPreview(result.profile?.avatar_url || firebaseUser.photoURL || '')
          setLandlordProfileOpen(false)
          if (result.application?.status === 'approved') {
            setLandlordHostelsLoading(true)
            try { const listingResult = await landlordHostelsRequest('GET'); if (!cancelled) setLandlordHostels(listingResult.hostels || []) }
            catch (listingError) { if (!cancelled) setError(listingError.message) }
            finally { if (!cancelled) setLandlordHostelsLoading(false) }
            try { const dashboardResult = await landlordManagementRequest('GET'); if (!cancelled) setLandlordDashboard(dashboardResult) }
            catch (dashboardError) { if (!cancelled) setLandlordDashboardError(dashboardError.message || 'The accommodation dashboard could not load.') }
          } else { setLandlordHostels([]); setLandlordHostelEditor(null) }
          setLandlordForm({ phone: result.application?.phone || '', hostelName: result.application?.hostel_name || '', area: result.application?.area || '', landmark: result.application?.landmark || '', locationUrl: result.application?.location_url || '' })
          setProfile((current) => ({ ...current, fullName: account.full_name || firebaseUser.displayName || '' }))
          setProfileSaved(false)
          setScreen('landlord')
          return
        }
        const result = await studentAccountRequest('GET')
        data = result.profile
      } catch (requestError) {
        profileError = requestError
      }
      if (cancelled) return
      if (profileError) {
        setError(profileError.message)
        setProfile({ fullName: firebaseUser.displayName || '', phone: '', registrationNumber: '', department: '', course: '', yearOfStudy: '', semester: '', whatsappNumber: '', accountType: 'student' })
        setProfileSaved(false)
        setIsAccommodationManager(false)
        setScreen('accountIssue')
        return
      }
      if (data) {
        setProfile({
          fullName: data.full_name || firebaseUser.displayName || '',
          phone: data.phone || '',
          registrationNumber: data.registration_number || '',
          department: data.department || '',
          course: data.course || '',
          yearOfStudy: data.year_of_study || '',
          semester: data.semester || '',
          whatsappNumber: data.whatsapp_number || '',
          accountType: data.account_type || 'student',
        })
        setPhotoPreview(data.avatar_url || firebaseUser.photoURL || '')
        const complete = Boolean(data.full_name && data.phone && data.registration_number && data.department && data.course && data.year_of_study && data.semester && data.whatsapp_number)
        setProfileSaved(complete)
        setScreen('home')
      } else {
        setProfile((current) => ({ ...current, fullName: firebaseUser.displayName || '' }))
        setProfileSaved(false)
        setScreen('home')
      }
    }
    loadProfile().catch((err) => {
      if (!cancelled) {
        setError(err.message || 'Could not load your profile.')
        setProfileSaved(false)
        setScreen('home')
      }
    })
    return () => { cancelled = true }
  }, [firebaseReady, firebaseUser])

  const authReady = firebaseReady
  const selectedUnit = classWorkspace.units.find((unit) => String(unit.id) === String(selectedUnitId)) || null
  const activeClub = myOrganizations.find((organization) => organization.id === selectedClubId) || myOrganizations[0] || null
  const organizerCheckInEvents = hubEvents.filter((event) => event.createdBy === firebaseUser?.uid && ['published', 'registration_open'].includes(event.status))
  const joinedOrganizations = hubOrganizations.filter((organization) => organization.viewerFollowing || myOrganizations.some((managed) => managed.id === organization.id))
  const visibleOrganizations = (organizationView === 'mine' ? joinedOrganizations : hubOrganizations).filter((organization) => {
    const query = organizationSearch.trim().toLocaleLowerCase()
    return !query || [organization.name, organization.type, organization.description, organization.campus].some((value) => String(value || '').toLocaleLowerCase().includes(query))
  })
  const publicClub = hubOrganizations.find((organization) => organization.id === publicClubId) || null
  const nextLesson = nextClassTime(classWorkspace.timetable, classClock)
  const nextLessonRemaining = nextLesson ? Math.max(0, nextLesson.target - classClock) : 0
  const nextLessonCountdown = `${Math.floor(nextLessonRemaining / 3600000)}h ${Math.floor((nextLessonRemaining % 3600000) / 60000)}m`
  const upcomingClassTasks = classWorkspace.tasks.filter((task) => new Date(`${String(task.due_at).replace(' ', 'T')}Z`) >= classClock).sort((a, b) => new Date(`${String(a.due_at).replace(' ', 'T')}Z`) - new Date(`${String(b.due_at).replace(' ', 'T')}Z`)).slice(0, 5)
  const strength = useMemo(() => {
    let score = 0
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++
    return score
  }, [password])

  const clearMessages = () => { setError(''); setNotice('') }

  useEffect(() => {
    if (!printingTicketId) return undefined
    const clearPrintingTicket = () => setPrintingTicketId('')
    window.addEventListener('afterprint', clearPrintingTicket)
    const timer = window.setTimeout(() => window.print(), 150)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('afterprint', clearPrintingTicket)
    }
  }, [printingTicketId])

  async function handleTicketDownload(ticket, posterUrl) {
    setDownloadingTicketId(ticket.id)
    setEventHubError('')
    try {
      await downloadAdmissionTicket(ticket, posterUrl)
    } catch (downloadError) {
      setEventHubError(downloadError.message || 'The ticket could not be downloaded.')
    } finally {
      setDownloadingTicketId('')
    }
  }

  const loadEventHub = useCallback(async () => {
    if (!firebaseUser) {
      setHubEvents([])
      setUnpaidEventFees([])
      setHubOrganizations([])
      setHubTickets([])
      setMyOrganizations([])
      setClubInvitations([])
      setPersonalPayoutConfigured(false)
      setOrganizerRequest(null)
      setCanReviewEventHub(false)
      setAdminQueue({ organizerRequests: [], events: [] })
      return
    }
    setEventHubLoading(true)
    setEventHubError('')
    try {
      const snapshot = await eventHubRequest('hub_snapshot')
      setHubEvents(snapshot.events || [])
      setUnpaidEventFees(snapshot.unpaidEventFees || [])
      setHubOrganizations(snapshot.organizations || [])
      setHubTickets(snapshot.tickets || [])
      setMyOrganizations(snapshot.myOrganizations || [])
      setClubInvitations(snapshot.clubInvitations || [])
      setPersonalPayoutConfigured(Boolean(snapshot.personalPayoutConfigured))
      setOrganizerRequest(snapshot.organizerRequest || null)
      setCanReviewEventHub(Boolean(snapshot.canReview))
      setAdminQueue(snapshot.adminQueue || { organizerRequests: [], events: [] })
    } catch (requestError) {
      setEventHubError(requestError.message || 'The Events & Clubs service is unavailable.')
    } finally {
      setEventHubLoading(false)
    }
  }, [firebaseUser])

  const loadClassWorkspace = useCallback(async () => {
    if (!firebaseUser) return
    setClassWorkspaceLoading(true)
    setClassWorkspaceError('')
    try {
      const result = await classWorkspaceRequest('GET', { query: '?action=class_workspace' })
      setClassWorkspace({ units: result.units || [], timetable: result.timetable || [], tasks: result.tasks || [], materials: result.materials || [], pending_materials: result.pending_materials || [], schedule_changes: result.schedule_changes || [], can_manage: Boolean(result.can_manage), scope: result.scope || null })
    } catch (requestError) {
      setClassWorkspaceError(requestError.message || 'Shared class information could not be loaded.')
    } finally {
      setClassWorkspaceLoading(false)
    }
  }, [firebaseUser])

  useEffect(() => {
    if (screen !== 'studentHome') return undefined
    const timer = window.setTimeout(() => { void loadClassWorkspace() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadClassWorkspace, screen, studentModule])

  const loadPublicHostels = useCallback(async () => {
    if (!firebaseUser) return
    setPublicHostelsLoading(true); setPublicHostelsError('')
    try {
      const result = await publicHostelsRequest()
      setPublicHostels((result.hostels || []).map((hostel) => ({ ...hostel, photos: (hostel.photos || []).map((photo) => ({ ...photo, url: `${PUBLIC_HOSTELS_API_URL}?photo=${encodeURIComponent(photo.id)}` })) })))
    } catch (requestError) { setPublicHostelsError(requestError.message || 'Published hostel listings could not be loaded.') }
    finally { setPublicHostelsLoading(false) }
  }, [firebaseUser])

  useEffect(() => {
    if (screen !== 'hostels' && screen !== 'digitalTwin' && !(screen === 'studentHome' && studentModule === 'hostels')) return undefined
    const timer = window.setTimeout(() => { void loadPublicHostels() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadPublicHostels, screen, studentModule])

  useEffect(() => {
    if (screen !== 'studentHome' || studentModule !== 'timetable') return undefined
    const timer = window.setInterval(() => setClassClock(new Date()), 30000)
    return () => window.clearInterval(timer)
  }, [screen, studentModule])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (screen !== 'studentHome' || studentModule !== 'units' || unitSection !== 'wikipedia' || wikiQuery.trim().length < 3) {
        setWikiResults([]); setWikiLoading(false); return
      }
      setWikiLoading(true)
      const params = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: wikiQuery.trim(), gsrlimit: '5', prop: 'extracts', exintro: '1', explaintext: '1', format: 'json', origin: '*' })
      fetch(`https://en.wikipedia.org/w/api.php?${params}`).then((response) => response.json()).then((data) => {
        if (!cancelled) setWikiResults(Object.values(data.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)))
      }).catch(() => { if (!cancelled) setWikiResults([]) }).finally(() => { if (!cancelled) setWikiLoading(false) })
    }, 350)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [screen, studentModule, unitSection, wikiQuery])

  async function mutateClassWorkspace(action, payload = {}, file = null, fileField = 'material') {
    setClassWorkspaceBusy(true)
    setClassWorkspaceError('')
    try {
      const result = await classWorkspaceRequest('POST', { action, payload, file, fileField })
      await loadClassWorkspace()
      return result
    } catch (requestError) {
      setClassWorkspaceError(requestError.message || 'That class workspace update could not be saved.')
      return null
    } finally {
      setClassWorkspaceBusy(false)
    }
  }

  async function handleUnitSubmit(event) {
    event.preventDefault()
    const result = await mutateClassWorkspace('create_unit', { name: unitForm.name, unit_code: unitForm.code, lecturer: unitForm.lecturer, description: unitForm.description })
    if (result) setUnitForm({ name: '', code: '', lecturer: '', description: '' })
  }

  async function handleTimetableSubmit(event) {
    event.preventDefault()
    const result = await mutateClassWorkspace(timetableForm.entryId ? 'update_timetable' : 'create_timetable', {
      entry_id: timetableForm.entryId || undefined, unit_id: timetableForm.unitId, day_of_week: timetableForm.day,
      lesson_date: timetableForm.date || '', start_time: timetableForm.start, end_time: timetableForm.end,
      venue: timetableForm.venue, change_message: timetableForm.changeMessage,
    })
    if (result) setTimetableForm({ entryId: '', unitId: '', day: 'Monday', date: '', start: '', end: '', venue: '', changeMessage: '' })
  }

  async function handleTaskSubmit(event) {
    event.preventDefault()
    let dueAt
    try { dueAt = new Date(taskForm.dueAt).toISOString() } catch { setClassWorkspaceError('Choose a valid date and time.'); return }
    const result = await mutateClassWorkspace('create_task', { unit_id: taskForm.unitId, task_type: taskForm.type, title: taskForm.title, topic: taskForm.topic, due_at: dueAt, instructions: taskForm.instructions, submission_method: taskForm.submissionMethod, submission_details: taskForm.submissionDetails })
    if (result) setTaskForm({ unitId: '', type: 'assignment', title: '', topic: '', dueAt: '', instructions: '', submissionMethod: 'physical', submissionDetails: '' })
  }

  async function handleMaterialSubmit(event) {
    event.preventDefault()
    if (materialForm.category !== 'video' && !materialFile) { setClassWorkspaceError('Choose a document or image to upload.'); return }
    const result = await mutateClassWorkspace('submit_material', { unit_id: selectedUnit?.id || materialForm.unitId, category: materialForm.category, title: materialForm.title, description: materialForm.description, source_url: materialForm.sourceUrl }, materialFile)
    if (result) { setMaterialForm({ unitId: '', category: 'notes', title: '', description: '', sourceUrl: '' }); setMaterialFile(null) }
  }

  async function handleTaskSubmission(event, taskId) {
    event.preventDefault()
    const form = event.currentTarget
    const file = form.elements.submission.files?.[0]
    if (!file) { setClassWorkspaceError('Choose the file to submit.'); return }
    const result = await mutateClassWorkspace('submit_task', { task_id: taskId }, file, 'submission')
    if (result) form.reset()
  }

  async function updateTaskProgress(taskId, status) {
    await mutateClassWorkspace('set_task_progress', { task_id: taskId, status })
  }

  async function reviewLearningMaterial(materialId, decision) {
    await mutateClassWorkspace('review_material', { material_id: materialId, decision })
  }

  async function refreshLandlordApplications(status = landlordQueueFilter) {
    if (!isAccommodationManager) return
    setLandlordQueueLoading(true)
    setLandlordQueueError('')
    try {
      const result = await landlordAdminRequest('GET', null, `?status=${encodeURIComponent(status)}`)
      setLandlordApplications(result.applications || [])
    } catch (requestError) {
      setLandlordQueueError(requestError.message || 'Landlord applications could not be loaded.')
    } finally {
      setLandlordQueueLoading(false)
    }
  }

  async function openLandlordActivationPortal() {
    clearMessages()
    setLandlordQueueNotice('')
    setScreen('landlordAdmin')
    await refreshLandlordApplications(landlordQueueFilter)
  }

  async function openLandlordVerificationDocument(uid, documentType) {
    const tab = window.open('about:blank', '_blank')
    if (tab) tab.opener = null
    try {
      const query = new URLSearchParams({ uid, document: documentType })
      const response = await authenticatedApiFetch(`${LANDLORD_ADMIN_API_URL}?${query}`)
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || 'That verification document could not be opened.')
      }
      const objectUrl = URL.createObjectURL(await response.blob())
      if (tab) tab.location.href = objectUrl
      else window.open(objectUrl, '_blank', 'noopener,noreferrer')
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
    } catch (requestError) {
      if (tab) tab.close()
      setLandlordQueueError(requestError.message || 'That verification document could not be opened.')
    }
  }

  async function reviewLandlordApplication(uid, decision) {
    const note = landlordReviewNotes[uid] || ''
    if (decision === 'rejected' && !note.trim()) {
      setLandlordQueueError('Add a review note before rejecting an application.')
      return
    }
    setLandlordReviewBusy(true)
    setLandlordQueueError('')
    setLandlordQueueNotice('')
    try {
      await landlordAdminRequest('POST', { uid, decision, note: note.trim() })
      setLandlordQueueNotice(decision === 'approved' ? 'Landlord application approved.' : 'Landlord application returned with your note.')
      await refreshLandlordApplications(landlordQueueFilter)
    } catch (requestError) {
      setLandlordQueueError(requestError.message || 'The landlord application could not be updated.')
    } finally {
      setLandlordReviewBusy(false)
    }
  }

  async function handleYoutubeSearch(event) {
    event.preventDefault()
    setYoutubeError('')
    setYoutubeLoading(true)
    setYoutubeSelected(null)
    try {
      const videos = await searchLearningVideos(youtubeQuery.trim())
      setYoutubeResults(videos)
      if (videos.length === 0) setYoutubeError('No embeddable videos matched that search. Try another topic or unit code.')
    } catch (requestError) {
      setYoutubeResults([])
      setYoutubeError(requestError.message || 'YouTube search is unavailable.')
    } finally {
      setYoutubeLoading(false)
    }
  }

  async function handleLibrarySearch(event) {
    event.preventDefault()
    setLibraryLoading(true)
    setLibraryError('')
    setLibrarySelectedVideo(null)
    try {
      const params = new URLSearchParams({ action: 'library_search' })
      if (libraryQuery.trim()) params.set('q', libraryQuery.trim())
      if (libraryCategory) params.set('category', libraryCategory)
      const result = await classWorkspaceRequest('GET', { query: `?${params}` })
      setLibraryResults(result.materials || [])
      if ((result.materials || []).length === 0) setLibraryError('No approved revision materials matched those filters yet.')
    } catch (requestError) {
      setLibraryResults([])
      setLibraryError(requestError.message || 'The E-Library search is unavailable.')
    } finally {
      setLibraryLoading(false)
    }
  }

  function editTimetableEntry(entry) {
    setTimetableForm({ entryId: String(entry.id), unitId: String(entry.unit_id), day: entry.day_of_week, date: entry.lesson_date || '', start: String(entry.start_time).slice(0, 5), end: String(entry.end_time).slice(0, 5), venue: entry.venue || '', changeMessage: '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function openLearningFile(fileId, submission = false) {
    const tab = window.open('about:blank', '_blank', 'noopener,noreferrer')
    try {
      const fileKey = submission ? 'submission' : 'file'
      const response = await authenticatedApiFetch(`${STUDENT_LEARNING_API_URL}?${fileKey}=${encodeURIComponent(fileId)}`)
      if (!response.ok) throw new Error('The file is not available.')
      const blobUrl = URL.createObjectURL(await response.blob())
      if (tab) tab.location.href = blobUrl
      else { const link = document.createElement('a'); link.href = blobUrl; link.download = 'class-resource'; link.click() }
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
    } catch (requestError) {
      tab?.close()
      setClassWorkspaceError(requestError.message || 'The file could not be opened.')
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadEventHub() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadEventHub])

  useEffect(() => {
    if (screen !== 'createEvent' || !firebaseUser || eventBanks.length) return
    eventPaymentRequest('banks').then((result) => setEventBanks(result.banks || [])).catch(() => {})
  }, [screen, firebaseUser, eventBanks.length])

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    const reference = query.get('reference') || query.get('trxref')
    if (!reference || query.get('event_payment') !== '1' || paymentCallbackHandled.current) return
    paymentCallbackHandled.current = true
    setEventHubBusy(true)
    const verification = firebaseUser
      ? eventPaymentRequest('verify', { reference })
      : fetch(EVENTS_PAYMENTS_API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verify', reference }) }).then(async (response) => { const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || 'Paystack payment could not be verified.'); return result })
    verification.then(async (result) => {
      if (result.ticket) setHubTickets((current) => [result.ticket, ...current.filter((ticket) => ticket.id !== result.ticket.id)])
      if (result.kind === 'ticket') { setEventHubNotice('Payment confirmed. Your ticket is ready in My Tickets.'); if (firebaseUser) setScreen('tickets') }
      else if (result.kind === 'free_event_fee') { setPendingEventFee(null); setEventHubNotice('KSh 1,000 event fee confirmed. Your event is now published.'); setScreen('events') }
      else if (result.kind === 'club_subscription') { setEventHubNotice('KSh 1,500 subscription confirmed. Your club is active for one month.'); if (result.organizationId) setSelectedClubId(result.organizationId); setScreen('clubAdmin') }
      if (firebaseUser) await loadEventHub()
    }).catch((error) => setEventHubError(error.message || 'Could not verify the Paystack transaction.')).finally(() => {
      query.delete('event_payment'); query.delete('reference'); query.delete('trxref')
      const cleaned = `${window.location.pathname}${query.size ? `?${query}` : ''}${window.location.hash}`
      window.history.replaceState({}, '', cleaned)
      setEventHubBusy(false)
    })
  }, [firebaseUser, loadEventHub])

  useEffect(() => {
    if (!firebaseUser || !window.location.hash.startsWith('#event-')) return
    const timer = window.setTimeout(() => {
      setSelectedEventId(decodeURIComponent(window.location.hash.slice('#event-'.length)))
      setScreen('eventDetails')
    }, 0)
    return () => window.clearTimeout(timer)
  }, [firebaseUser])

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('event-ref')
    if (!firebaseUser || !code || !window.location.hash.startsWith('#event-')) return
    const eventId = decodeURIComponent(window.location.hash.slice('#event-'.length))
    const event = hubEvents.find((item) => item.id === eventId)
    if (!event || String(event.referralsEnabled) !== 'true') return
    const key = `event-ref-click:${eventId}:${code}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    void eventHubRequest('record_event_referral_click', { eventId, code }).catch(() => sessionStorage.removeItem(key))
  }, [firebaseUser, hubEvents])

  useEffect(() => {
    if (!firebaseUser || !window.location.hash.startsWith('#club-')) return
    const timer = window.setTimeout(() => {
      setPublicClubId(decodeURIComponent(window.location.hash.slice('#club-'.length)))
      setScreen('clubDetails')
    }, 0)
    return () => window.clearTimeout(timer)
  }, [firebaseUser])

  useEffect(() => {
    if (!profileSaved || organizerRequest?.status !== 'approved' || myOrganizations.length === 0 || clubLandingAutoOpened) return
    if (window.location.hash.startsWith('#club-') || window.location.hash.startsWith('#event-')) return
    setSelectedClubId(myOrganizations[0].id)
    setScreen('clubAdmin')
    setClubLandingAutoOpened(true)
  }, [profileSaved, organizerRequest, myOrganizations, clubLandingAutoOpened])

  useEffect(() => {
    if (!activeClub) return
    setClubEditForm({ name: activeClub.name || '', type: activeClub.type || 'club', description: activeClub.description || '', contactEmail: activeClub.contactEmail || '', contactPhone: activeClub.contactPhone || '', socialLinks: Array.isArray(activeClub.socialLinks) ? activeClub.socialLinks : [], logoFile: null, logoPreview: activeClub.logoUrl || '', leaders: (activeClub.leaders || []).map((leader) => ({ ...leader, photoFile: null, photoPreview: leader.photoUrl || '' })) })
    setClubMemberPermissionDraft(Object.fromEntries((activeClub.memberAccess || []).map((member) => [member.id, member.permissions || []])))
  }, [activeClub?.id])

  async function submitHubAction(action, payload, successMessage) {
    setEventHubBusy(true)
    setEventHubError('')
    setEventHubNotice('')
    try {
      const result = await eventHubRequest(action, payload)
      setEventHubNotice(successMessage)
      await loadEventHub()
      return result
    } catch (requestError) {
      setEventHubError(requestError.message || 'The request could not be completed.')
      return null
    } finally {
      setEventHubBusy(false)
    }
  }

  async function handleOrganizerRequest(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    if (!organizerForm.logoFile) { setEventHubError('Upload a club or society logo to continue.'); return }
    if (!organizerForm.leaders.length || organizerForm.leaders.some((leader) => !leader.name.trim() || !leader.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leader.email) || !leader.position.trim() || !leader.photoFile)) { setEventHubError('Add each leader’s name, valid email, custom position, and photo.'); return }
    let logo
    let leaders
    try {
      logo = await encodeClubImage(organizerForm.logoFile)
      leaders = await Promise.all(organizerForm.leaders.map(async (leader) => ({ name: leader.name.trim(), email: leader.email.trim().toLowerCase(), position: leader.position.trim(), photo: await encodeClubImage(leader.photoFile) })))
    } catch (imageError) { setEventHubError(imageError.message || 'One of the images could not be prepared.'); return }
    const result = await submitHubAction('request_organizer', {
      organizationName: organizerForm.organizationName,
      organizationType: organizerForm.organizationType,
      description: organizerForm.description,
      logo,
      leaders,
      fullName: profile.fullName,
      studentRegNo: profile.registrationNumber,
      phone: profile.phone,
    }, 'Club details saved. Complete the subscription payment to activate it.')
    if (result?.request) {
      setOrganizerRequest(result.request)
      try {
        const payment = await eventPaymentRequest('start_club_subscription', { requestId: result.request.id, returnUrl: window.location.origin })
        if (!payment.authorizationUrl) throw new Error('Paystack did not return a checkout link.')
        window.location.assign(payment.authorizationUrl)
        return
      } catch (error) {
        setEventHubError(error.message || 'Could not start the KSh 1,500 club subscription payment.')
      }
      setOrganizerForm({ organizationName: '', organizationType: 'club', description: '', logoFile: null, logoPreview: '', leaders: [{ name: '', email: '', position: '', photoFile: null, photoPreview: '' }] })
      formElement.reset()
    }
  }

  async function renewClubSubscription(organization) {
    setEventHubBusy(true)
    setEventHubError('')
    try {
      const payment = await eventPaymentRequest('start_club_subscription', { organizationId: organization.id, returnUrl: window.location.origin })
      if (!payment.authorizationUrl) throw new Error('Paystack did not return a checkout link.')
      window.location.assign(payment.authorizationUrl)
    } catch (error) {
      setEventHubError(error.message || 'Could not start the club subscription payment.')
      setEventHubBusy(false)
    }
  }

  async function acceptClubInvitation(invitation) {
    const result = await submitHubAction('accept_club_invitation', { invitationId: invitation.id }, `You now have ${invitation.role} access to ${invitation.organizationName}.`)
    if (result) {
      setSelectedClubId(invitation.organizationId)
      setScreen('clubAdmin')
    }
  }

  async function saveClubMemberPermissions() {
    if (!activeClub) return
    const members = (activeClub.memberAccess || []).filter((member) => member.role === 'leader').map((member) => ({ id: member.id, permissions: clubMemberPermissionDraft[member.id] || [] }))
    await submitHubAction('update_club_member_permissions', { organizationId: activeClub.id, members }, 'Leader access updated.')
  }

  async function startFreeEventFeePayment(event) {
    setEventHubBusy(true)
    setEventHubError('')
    try {
      const payment = await eventPaymentRequest('start_event_fee', { eventId: event.id, returnUrl: window.location.origin })
      if (!payment.authorizationUrl) throw new Error('Paystack did not return a checkout link.')
      window.location.assign(payment.authorizationUrl)
    } catch (error) {
      setEventHubError(error.message || 'Could not start the KSh 1,000 event publishing fee payment.')
      setEventHubBusy(false)
    }
  }

  async function handleCreateEvent(event) {
    event.preventDefault()
    const hasPaidTicket = eventForm.ticketTypes.some((tier) => Number(tier.priceKes) > 0 || tier.pricingMode === 'paid')
    const selectedOrganization = myOrganizations.find((organization) => organization.id === eventForm.organizationId)
    const payoutAlreadySet = selectedOrganization ? Boolean(selectedOrganization.paystackSubaccountCode) : personalPayoutConfigured
    if (hasPaidTicket && !payoutAlreadySet) {
      if (!eventForm.settlementBankCode || !eventForm.settlementAccountNumber.trim()) { setEventHubError('Add the organizer bank account for automatic Paystack ticket settlements.'); return }
      try {
        setEventHubBusy(true)
        await eventPaymentRequest('create_subaccount', { businessName: selectedOrganization?.name || eventForm.title || profile.fullName || 'Chuka event organizer', bankCode: eventForm.settlementBankCode, accountNumber: eventForm.settlementAccountNumber.trim(), organizationId: selectedOrganization?.id || '' })
        if (!selectedOrganization) setPersonalPayoutConfigured(true)
      } catch (error) {
        setEventHubError(error.message || 'Could not set up the Paystack payout account.')
        setEventHubBusy(false)
        return
      }
      setEventHubBusy(false)
    }
    let image
    try { image = eventPosterFile ? await encodeClubImage(eventPosterFile) : null }
    catch (imageError) { setEventHubError(imageError.message || 'The event poster could not be prepared.'); return }
    const { settlementBankCode, settlementAccountNumber, ...eventData } = eventForm
    const payload = { ...eventData, organizationId: eventForm.organizationId || '', ticketTypes: eventForm.ticketTypes.map((tier) => ({ ...tier, capacity: Number(tier.capacity) || Number(eventForm.capacity) })), image, ...(editingEventId ? { eventId: editingEventId } : {}) }
    if (payload.startAt) payload.startAt = new Date(payload.startAt).toISOString()
    if (payload.endAt) payload.endAt = new Date(payload.endAt).toISOString()
    const action = editingEventId ? 'update_event' : 'create_event'
    const result = await submitHubAction(action, payload, editingEventId ? 'Your event has been updated.' : 'Your event is being prepared.')
    if (result?.event) {
      if (!editingEventId && result.event.status === 'fee_pending') {
        setPendingEventFee(result.event)
        await startFreeEventFeePayment(result.event)
        return
      }
      setEventForm((current) => ({ ...current, title: '', description: '', startAt: '', endAt: '', venue: '', capacity: '100', ticketType: 'Regular', ticketPricing: 'free', ticketPriceKes: '', ticketInclusions: '', paymentMethod: 'mpesa_phone', paymentDetails: '', ticketTypes: [{ id: '', name: 'Regular', priceKes: '0', pricingMode: 'free', capacity: '100', inclusions: '', paymentMethod: 'mpesa_phone', paymentDetails: '', paymentInstructions: '' }] }))
      setEventPosterFile(null)
      setEventPosterPreview('')
      setEditingEventId('')
      setScreen('events')
    }
  }

  function beginEventEdit(event) {
    setEditingEventId(event.id)
    setEventForm({ organizationId: event.organizationId || '', title: event.title || '', description: event.description || '', category: event.category || 'Campus', startAt: eventDateTimeInput(event.startAt), endAt: eventDateTimeInput(event.endAt), venue: event.venue || '', capacity: String(event.capacity || '100'), contactEmail: event.contactEmail || '', contactPhone: event.contactPhone || '', referralsEnabled: String(event.referralsEnabled) === 'true', referralRewardMode: event.referralRewardMode || 'fixed', referralRewardValue: String(event.referralRewardValue || ''), ticketType: event.ticketType || 'Regular', ticketPricing: Number(event.ticketPriceKes || 0) > 0 ? 'paid' : 'free', ticketPriceKes: Number(event.ticketPriceKes || 0) > 0 ? String(event.ticketPriceKes) : '', ticketInclusions: event.ticketInclusions || '', paymentMethod: event.paymentMethod || 'mpesa_phone', paymentDetails: event.paymentDetails || '', ticketTypes: (event.ticketTypes?.length ? event.ticketTypes : [{ id: '', name: event.ticketType || 'Regular', priceKes: String(event.ticketPriceKes || 0), capacity: String(event.capacity || 100), inclusions: event.ticketInclusions || '', paymentMethod: event.paymentMethod || 'mpesa_phone', paymentDetails: event.paymentDetails || '', paymentInstructions: '' }]).map((tier) => ({ ...tier, priceKes: String(tier.priceKes ?? 0), capacity: String(tier.capacity || event.capacity || 100), pricingMode: Number(tier.priceKes || 0) > 0 ? 'paid' : 'free', paymentInstructions: tier.paymentInstructions || '' })) })
    setEventPosterFile(null)
    setEventPosterPreview(event.imageUrl || '')
    setEventHubError('')
    setEventHubNotice('')
    setScreen('createEvent')
  }

  function openIndependentEventForm() {
    if (!editingEventId) setEventForm((current) => ({ ...current, organizationId: '' }))
    setScreen('createEvent')
  }

  function openEventPage(event) {
    setSelectedEventId(event.id)
    setScreen('eventDetails')
    window.history.pushState({}, '', eventShareUrl(event))
  }

  function closeEventPage() {
    setSelectedEventId('')
    if (window.location.hash.startsWith('#event-')) window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`)
    setScreen('events')
  }

  function openOrganizationPage(organization) {
    setPublicClubId(organization.id)
    setScreen('clubDetails')
    const url = new URL(window.location.href)
    url.hash = `club-${organization.id}`
    window.history.pushState({}, '', url)
  }

  function closeOrganizationPage() {
    setPublicClubId('')
    if (window.location.hash.startsWith('#club-')) window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`)
    setScreen('clubs')
  }

  async function inviteToOrganization(organization) {
    const url = new URL(window.location.href)
    url.hash = `club-${organization.id}`
    const inviteUrl = url.toString()
    const text = `Join ${organization.name} on Chuka Comrades! See the club page and join here: ${inviteUrl}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `Join ${organization.name}`, text, url: inviteUrl })
        return
      }
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
    } catch (shareError) {
      if (shareError?.name !== 'AbortError') setEventHubError('Could not prepare the club invitation. Please try again.')
    }
  }

  function cancelEventEdit() {
    setEditingEventId('')
    setEventPosterFile(null)
    setEventPosterPreview('')
    setScreen('events')
  }

  async function handleDeleteEvent(event) {
    if (!window.confirm(`Delete “${event.title}”? It will be removed from the public events page.`)) return
    const result = await submitHubAction('delete_event', { eventId: event.id }, 'Event removed from the public events page.')
    if (result?.event) setHubEvents((current) => current.filter((item) => item.id !== event.id))
  }

  async function handleClubPostSubmit(event) {
    event.preventDefault()
    if (!activeClub) return
    if (!clubPostText.trim() && !clubPostImageFile) { setEventHubError('Write an update or choose an image to publish.'); return }
    let image
    try { image = clubPostImageFile ? await encodeClubImage(clubPostImageFile) : null }
    catch (imageError) { setEventHubError(imageError.message || 'The image could not be prepared.'); return }
    const result = await submitHubAction('create_organization_post', { organizationId: activeClub.id, body: clubPostText, image }, 'Your club update has been published.')
    if (result?.post) {
      setClubPostText('')
      setClubPostImageFile(null)
      setClubPostImagePreview('')
    }
  }

  async function handleClubUpdateSubmit(event) {
    event.preventDefault()
    if (!activeClub) return
    if (!clubEditForm.leaders.length || clubEditForm.leaders.some((leader) => !leader.name.trim() || !leader.position.trim() || (!leader.id && (!leader.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leader.email))) || (!leader.photoFile && !leader.photoUrl))) { setEventHubError('Each club leader needs a name, position, valid admin email, and photo.'); return }
    let logo
    let leaders
    try {
      logo = clubEditForm.logoFile ? await encodeClubImage(clubEditForm.logoFile) : null
      leaders = await Promise.all(clubEditForm.leaders.map(async (leader) => ({ id: leader.id, name: leader.name.trim(), email: leader.email?.trim().toLowerCase() || '', position: leader.position.trim(), photo: leader.photoFile ? await encodeClubImage(leader.photoFile) : null })))
    } catch (imageError) { setEventHubError(imageError.message || 'One of the images could not be prepared.'); return }
    const result = await submitHubAction('update_organization', { organizationId: activeClub.id, name: clubEditForm.name, type: clubEditForm.type, description: clubEditForm.description, contactEmail: clubEditForm.contactEmail, contactPhone: clubEditForm.contactPhone, socialLinks: clubEditForm.socialLinks, logo, leaders }, 'Club details updated.')
    if (result?.organization) setClubEditForm((current) => ({ ...current, socialLinks: result.organization.socialLinks || current.socialLinks, logoFile: null, logoPreview: result.organization.logoUrl || '', leaders: (result.organization.leaders || []).map((leader) => ({ ...leader, photoFile: null, photoPreview: leader.photoUrl || '' })) }))
  }

  async function handleTicketRegistration(eventId, ticketTierId) {
    const referralCode = new URLSearchParams(window.location.search).get('event-ref') || ''
    const result = await submitHubAction('register_free', { eventId, ticketTierId, referralCode }, 'Your free ticket is ready in My Tickets.')
    if (result?.ticket) setHubTickets((current) => [result.ticket, ...current.filter((ticket) => ticket.id !== result.ticket.id)])
  }

  async function createEventReferralLink(event) {
    setEventHubBusy(true)
    setEventHubError('')
    try {
      const result = await eventHubRequest('create_event_referral', { eventId: event.id })
      const url = eventShareUrl(event, result.referral.code)
      setEventReferralLinks((current) => ({ ...current, [event.id]: { ...result.referral, url } }))
      await navigator.clipboard.writeText(url)
      setEventHubNotice(`Referral link copied · ${result.referral.rewardMode === 'percent' ? `${result.referral.rewardValue}%` : `KSh ${Number(result.referral.rewardValue || 0).toLocaleString()}`} per paid ticket.`)
    } catch (error) {
      setEventHubError(error.message || 'Could not create an event referral link.')
    } finally {
      setEventHubBusy(false)
    }
  }

  async function settleEventReferralReward(event, referral) {
    const key = `${event.id}:${referral.id}`
    const values = referralPayoutInputs[key] || {}
    const result = await submitHubAction('settle_event_referral', { referralId: referral.id, amountKes: values.amountKes, paymentReference: values.paymentReference }, 'Referral reward payment recorded.')
    if (result?.payout) setReferralPayoutInputs((current) => ({ ...current, [key]: { amountKes: '', paymentReference: '' } }))
  }

  async function handlePaidTicketCheckout(event, tier) {
    setEventHubBusy(true)
    setEventHubError('')
    try {
      const referralCode = new URLSearchParams(window.location.search).get('event-ref') || ''
      const payment = await eventPaymentRequest('start_ticket', { eventId: event.id, ticketTierId: tier.id, email: firebaseUser?.email || '', referralCode, returnUrl: window.location.origin })
      if (!payment.authorizationUrl) throw new Error('Paystack did not return a checkout link.')
      window.location.assign(payment.authorizationUrl)
    } catch (error) {
      setEventHubError(error.message || 'Could not start Paystack checkout.')
      setEventHubBusy(false)
    }
  }

  async function handleShareEvent(event) {
    const posterUrl = event.imageUrl ? clubImageSource(event.imageUrl) : new URL('/events-logo.jpg', window.location.origin).toString()
    const shareData = { title: event.title, text: `${eventShareText(event)}\nEvent poster: ${posterUrl}`, url: eventShareUrl(event) }
    try {
      if (navigator.share) {
        try {
          const poster = await buildEventSharePoster(event)
          if (navigator.canShare?.({ files: [poster] })) shareData.files = [poster]
        } catch { /* Share the event details and poster link if image export is unavailable. */ }
        await navigator.share(shareData)
      } else {
        await navigator.clipboard.writeText(shareData.text)
        setEventHubNotice('Event details and poster link copied. Share them with your friends.')
      }
    } catch (shareError) {
      if (shareError?.name !== 'AbortError') setEventHubError('Could not share this event from your browser.')
    }
  }

  async function handleWhatsAppShareEvent(event) {
    const posterUrl = event.imageUrl ? clubImageSource(event.imageUrl) : new URL('/events-logo.jpg', window.location.origin).toString()
    const message = `${eventShareText(event)}\nEvent poster: ${posterUrl}`
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`
    const shareWindow = window.open('about:blank', '_blank')
    setEventHubError('')
    try {
      if (navigator.share) {
        try {
          const poster = await buildEventSharePoster(event)
          if (navigator.canShare?.({ files: [poster] })) {
            shareWindow?.close()
            await navigator.share({ title: event.title, text: eventShareText(event), files: [poster] })
            return
          }
        } catch (shareError) {
          if (shareError?.name === 'AbortError') { shareWindow?.close(); return }
        }
      }
      if (shareWindow) shareWindow.location.href = whatsappUrl
      else {
        await navigator.clipboard.writeText(message)
        setEventHubNotice('Event details and poster link copied. Paste them into WhatsApp to share.')
      }
    } catch (shareError) {
      shareWindow?.close()
      if (shareError?.name !== 'AbortError') setEventHubError('Could not prepare the WhatsApp event share.')
    }
  }

  async function toggleOrganizationFollow(organization) {
    const action = organization.viewerFollowing ? 'unfollow_organization' : 'follow_organization'
    await submitHubAction(action, { organizationId: organization.id }, organization.viewerFollowing ? `You unfollowed ${organization.name}.` : `You are now following ${organization.name}.`)
  }

  async function reviewHubItem(action, payload, successMessage) {
    return submitHubAction(action, payload, successMessage)
  }

  async function confirmOrganizerTicket(value) {
    if (!organizerCheckInEventId || !value || ticketCheckInBusy) return
    setTicketCheckInBusy(true)
    setTicketScanResult(null)
    try {
      const response = await eventHubRequest('check_in_ticket', { eventId: organizerCheckInEventId, ticketValue: value })
      setTicketScanResult(response.result || null)
      setTicketCheckInInput('')
      await loadEventHub()
    } catch (checkInError) {
      setTicketScanResult({ error: checkInError.message || 'Could not confirm this ticket.' })
    } finally {
      setTicketCheckInBusy(false)
    }
  }

  async function handleEmailSubmit(event, options = {}) {
    const { accountType = 'user', submitMode = mode, emailValue = email, passwordValue = password, fullNameValue = profile.fullName, feedback = {} } = options
    const reportError = feedback.setError || setError
    const reportNotice = feedback.setNotice || setNotice
    const reportBusy = feedback.setBusy || setBusy
    event.preventDefault()
    reportError('')
    reportNotice('')
    reportBusy(true)
    pendingAccountTypeRef.current = accountType
    pendingAuthModeRef.current = submitMode
    try {
      await setPersistence(auth, browserLocalPersistence)
      if (submitMode === 'signup') {
        const credential = await createUserWithEmailAndPassword(auth, emailValue.trim(), passwordValue)
        if (fullNameValue.trim()) {
          await updateProfile(credential.user, { displayName: fullNameValue.trim() })
        }
        await credential.user.getIdToken(true)
        reportNotice(accountType === 'landlord' ? 'Landlord account created. Submit your hostel details and verification documents to continue.' : 'Your account has been created. Complete your campus profile to continue.')
      } else {
        await signInWithEmailAndPassword(auth, emailValue.trim(), passwordValue)
        reportNotice('Signed in successfully.')
      }
    } catch (err) {
      if (submitMode === 'signup' && err.code === 'auth/email-already-in-use') {
        reportError('This email already has an account. Sign in with Google, or sign in with your existing email password.')
      } else if (submitMode === 'signin' && ['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'].includes(err.code)) {
        reportError('That email and password did not match. If you created your account with Google, choose Sign in with Google. Otherwise check your password or use Forgot password to reset it.')
      } else {
        reportError(err.message || 'We could not complete that request. Please try again.')
      }
    } finally {
      reportBusy(false)
    }
  }

  function openManagerLogin() {
    managerPortalRequestedRef.current = true
    setManagerPortalLogin(true)
    setAuthAccountType('user')
    setMode('signin')
    setScreen('signin')
    clearMessages()
    setPassword('')
  }

  function closeManagerLogin() {
    managerPortalRequestedRef.current = false
    setManagerPortalLogin(false)
    setAuthAccountType('user')
    setMode('signin')
    clearMessages()
  }

  async function handleGoogleSignIn(accountType = 'user', submitMode = mode, feedback = {}) {
    const reportError = feedback.setError || setError
    const reportNotice = feedback.setNotice || setNotice
    const reportBusy = feedback.setBusy || setBusy
    reportError('')
    reportNotice('')
    reportBusy(true)
    pendingAccountTypeRef.current = accountType
    pendingAuthModeRef.current = submitMode
    try {
      await setPersistence(auth, browserLocalPersistence)
      const credential = await signInWithPopup(auth, googleProvider)
      await credential.user.getIdToken(true)
    } catch (err) {
      reportError(err.message || 'Google sign-in could not be completed.')
    } finally {
      reportBusy(false)
    }
  }

  async function notifyLandlordPasswordChanged() {
    if (appAccountType !== 'landlord') return true
    try {
      const result = await landlordRequest('POST', { action: 'password_changed_notification' })
      return result.notification_sent === true
    } catch {
      return false
    }
  }

  async function handleLinkEmailPassword() {
    clearMessages()
    if (!firebaseUser?.email) {
      setError('This Google account does not have an email address we can use.')
      return
    }
    if (firebaseUser.providerData.some((provider) => provider.providerId === 'password') || passwordLinked) {
      setNotice('Email and password sign-in is already linked to this account.')
      return
    }
    if (linkPassword.length < 8) {
      setError('Choose a password with at least 8 characters.')
      return
    }
    if (linkPassword !== confirmLinkPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const credential = EmailAuthProvider.credential(firebaseUser.email, linkPassword)
      const result = await linkWithCredential(firebaseUser, credential)
      await result.user.getIdToken(true)
      setPasswordLinked(true)
      setLinkPassword('')
      setConfirmLinkPassword('')
      const notified = await notifyLandlordPasswordChanged()
      setNotice(appAccountType === 'landlord'
        ? `Email and password sign-in is now linked.${notified ? ' A security notice was sent to your WhatsApp number.' : ' The WhatsApp security notice could not be delivered.'}`
        : 'Email and password sign-in is now linked to this Google account.')
    } catch (err) {
      if (err.code === 'auth/email-already-in-use' || err.code === 'auth/credential-already-in-use') {
        setError('That email is already linked to a different Firebase account. Sign in with that account or contact support; accounts cannot be merged automatically.')
      } else if (err.code === 'auth/provider-already-linked') {
        setPasswordLinked(true)
        setNotice('Email and password sign-in is already linked to this account.')
      } else {
        setError(err.message || 'We could not add email and password sign-in.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleChangePassword() {
    clearMessages()
    if (!firebaseUser?.email) {
      setError('This account does not have an email address for password sign-in.')
      return
    }
    if (newPassword.length < 8) {
      setError('Choose a new password with at least 8 characters.')
      return
    }
    if (newPassword !== confirmNewPassword) {
      setError('The new passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const credential = EmailAuthProvider.credential(firebaseUser.email, currentPassword)
      await reauthenticateWithCredential(firebaseUser, credential)
      await updatePassword(firebaseUser, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      const notified = await notifyLandlordPasswordChanged()
      setNotice(appAccountType === 'landlord'
        ? `Your password was changed successfully.${notified ? ' A confirmation was sent to your saved WhatsApp number.' : ' The WhatsApp confirmation could not be delivered.'}`
        : 'Your password has been changed.')
    } catch (err) {
      setError(err.code === 'auth/requires-recent-login'
        ? 'Please sign out and sign back in, then try changing your password again.'
        : err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password'
          ? 'The current password is incorrect.'
          : err.message || 'We could not change your password.')
    } finally {
      setBusy(false)
    }
  }

  async function handleForgotPassword(targetEmail = email, feedback = {}) {
    const reportError = feedback.setError || setError
    const reportNotice = feedback.setNotice || setNotice
    const reportBusy = feedback.setBusy || setBusy
    reportError('')
    reportNotice('')
    if (!targetEmail.trim()) {
      reportError('Enter your email address first, then choose Forgot password.')
      return
    }
    reportBusy(true)
    try {
      await sendPasswordResetEmail(auth, targetEmail.trim(), {
        url: `${window.location.origin}/`,
        handleCodeInApp: false,
      })
      reportNotice('If an account exists for that email, a password reset link will be sent.')
    } catch (err) {
      reportError(err.message || 'We could not send the reset email.')
    } finally {
      reportBusy(false)
    }
  }

  async function handleSignOut() {
    clearMessages()
    setBusy(true)
    try {
      await firebaseSignOut(auth)
      setScreen('signin')
      managerPortalRequestedRef.current = false
      setManagerPortalLogin(false)
      setProfileSaved(false)
      setPassword('')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      setLinkPassword('')
      setConfirmLinkPassword('')
      setPasswordLinked(false)
      setPhotoPreview('')
      setPhotoFile(null)
      setLandlordProfileOpen(false)
      setLandlordProfileFile(null)
      setLandlordProfilePhotoPreview('')
    } catch (err) {
      setError(err.message || 'Sign out failed.')
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile(event, returnScreen = 'home') {
    event.preventDefault()
    clearMessages()
    if (!firebaseUser) return
    if (!profile.fullName.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (!profile.phone.trim() || !profile.registrationNumber.trim() || !profile.department.trim() || !profile.course.trim() || !profile.yearOfStudy || !profile.semester || !profile.whatsappNumber.trim()) {
      setError('Complete your phone, registration number, department, course, year of study, semester, and WhatsApp number to activate your student account.')
      setScreen('student')
      return
    }
    setBusy(true)
    try {
      let avatarUrl = (photoPreview && !photoFile ? photoPreview : firebaseUser.photoURL) || null
      if (photoFile) {
        const extension = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const filePath = `${firebaseUser.uid}/avatar-${Date.now()}.${extension}`
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, photoFile, { upsert: true, contentType: photoFile.type })
        if (uploadError) throw uploadError
        const { data: publicUrl } = supabase.storage.from('avatars').getPublicUrl(filePath)
        avatarUrl = publicUrl.publicUrl
      }
      const payload = {
        user_id: firebaseUser.uid,
        email: firebaseUser.email,
        full_name: profile.fullName.trim(),
        phone: profile.phone.trim() || null,
        registration_number: profile.registrationNumber.trim() || null,
        department: profile.department.trim() || null,
        course: profile.course.trim() || null,
        year_of_study: profile.yearOfStudy || null,
        semester: profile.semester.trim() || null,
        whatsapp_number: profile.whatsappNumber.trim() || null,
        account_type: profile.accountType || 'student',
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      }
      await studentAccountRequest('PUT', payload)
      if (firebaseUser.displayName !== profile.fullName.trim() || firebaseUser.photoURL !== avatarUrl) {
        await updateProfile(firebaseUser, { displayName: profile.fullName.trim(), photoURL: avatarUrl || undefined })
      }
      setPhotoFile(null)
      setPhotoPreview(avatarUrl || '')
      setProfileSaved(true)
      setNotice(returnScreen === 'student' || returnScreen === 'studentHome' ? 'Your student account is active. Welcome to Chuka Comrades.' : 'Your campus profile has been saved securely.')
      setStudentModule('overview')
      setScreen(returnScreen === 'student' ? 'studentHome' : returnScreen)
    } catch (err) {
      setError(err.message || 'We could not save your profile.')
    } finally {
      setBusy(false)
    }
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Use a JPG, PNG or WEBP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Choose an image smaller than 5 MB.')
      return
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(URL.createObjectURL(file))
    setPhotoFile(file)
    setError('')
  }

  async function saveLandlordProfile(event) {
    event.preventDefault()
    clearMessages()
    if (!firebaseUser) return
    const fullName = landlordProfile.fullName.trim()
    const phone = landlordProfile.phone.trim()
    const whatsappNumber = landlordProfile.whatsappNumber.trim()
    const nextEmail = landlordProfile.email.trim()
    if (!fullName || !phone || !whatsappNumber || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      setError('Enter your full name, valid email, phone number, and WhatsApp number.')
      return
    }
    setLandlordProfileBusy(true)
    let avatarUrl = landlordProfile.avatarUrl || firebaseUser.photoURL || ''
    try {
      if (landlordProfileFile) {
        const extension = landlordProfileFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const filePath = `${firebaseUser.uid}/landlord-avatar-${Date.now()}.${extension}`
        const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, landlordProfileFile, { upsert: true, contentType: landlordProfileFile.type })
        if (uploadError) throw uploadError
        const { data: publicUrl } = supabase.storage.from('avatars').getPublicUrl(filePath)
        avatarUrl = publicUrl.publicUrl
      }
      await updateProfile(firebaseUser, { displayName: fullName, photoURL: avatarUrl || undefined })
      const result = await landlordRequest('POST', { action: 'update_profile', full_name: fullName, phone, whatsapp_number: whatsappNumber, avatar_url: avatarUrl })
      setLandlordProfile((current) => ({ ...current, fullName, phone, whatsappNumber, avatarUrl: result.profile?.avatar_url || avatarUrl }))
      setLandlordProfilePhotoPreview(result.profile?.avatar_url || avatarUrl)
      setLandlordProfileFile(null)
      setLandlordForm((current) => ({ ...current, phone }))
      let emailNotice = ''
      if (nextEmail.toLowerCase() !== String(firebaseUser.email || '').toLowerCase()) {
        try {
          await verifyBeforeUpdateEmail(firebaseUser, nextEmail)
          emailNotice = ` A verification link was sent to ${nextEmail}; confirm it, then sign in again with the new email.`
        } catch (emailError) {
          const detail = emailError.code === 'auth/requires-recent-login'
            ? ' Sign out and sign back in, then submit the email change again.'
            : ` Email change could not be started: ${emailError.message || 'try again.'}`
          setError(`Your name, photo, and contact numbers were saved.${detail}`)
          setLandlordProfileOpen(false)
          return
        }
      }
      setNotice(`Your landlord profile has been saved.${emailNotice}`)
      setLandlordProfileOpen(false)
    } catch (profileError) {
      setError(profileError.message || 'We could not save your landlord profile.')
    } finally {
      setLandlordProfileBusy(false)
    }
  }

  async function handleLandlordApplicationSubmit(event) {
    event.preventDefault()
    clearMessages()
    if (!landlordIdFile || !landlordProofFile) {
      setError('Upload a government ID and proof that you own or are authorized to manage the hostel.')
      return
    }
    setLandlordSubmitting(true)
    try {
      const [idDocument, proofDocument] = await Promise.all([encodeUpload(landlordIdFile), encodeUpload(landlordProofFile)])
      const result = await landlordRequest('POST', {
        phone: landlordForm.phone.trim(),
        hostel_name: landlordForm.hostelName.trim(),
        area: landlordForm.area.trim(),
        landmark: landlordForm.landmark.trim(),
        location_url: landlordForm.locationUrl.trim(),
        id_document: idDocument,
        proof_document: proofDocument,
      })
      setLandlordApplication(result.application)
      setLandlordIdFile(null)
      setLandlordProofFile(null)
      setNotice(result.admin_notification_sent
        ? 'Your landlord verification request is submitted. The Accommodation Manager has been notified and will review your documents.'
        : 'Your landlord verification request is saved and waiting for manager review. The WhatsApp notification could not be sent, but an admin can still review it in the portal.')
    } catch (requestError) {
      setError(requestError.message || 'We could not submit your landlord verification request.')
    } finally {
      setLandlordSubmitting(false)
    }
  }

  function newLandlordHostelDraft(hostel = null) {
    setLandlordPreviewOpen(false); setLandlordPreviewPhotoUrls({})
    setLandlordHostelEditor(hostel ? { ...hostel, rooms: (hostel.rooms || []).map((room) => ({ ...room, deposit_kes: room.deposit_kes ?? hostel.deposit_kes ?? '', sharing_capacity: room.sharing_capacity || 1, identifiers: Array.isArray(room.identifiers) ? room.identifiers : [] })), amenities: hostel.amenities || {} } : {
      id: null, hostel_name: '', area: landlordApplication?.area || '', landmark: '', walking_minutes: '', location_url: '', description: '', house_rules: '', phone: landlordApplication?.phone || '', show_phone: 0, status: 'published', rooms: [{ type: '', rent_kes: '', deposit_kes: '', sharing_capacity: 1, period: 'month', semester_label: '', semester_start: '', semester_end: '', semester_due_date: '', identifiers: [] }], amenities: { water: 'none', electricity: 'none', wifi: 'none', security: 'none', bed: 'none', chair: 'none', table: 'none' }, photos: [], new_photos: []
    })
    setLandlordHostelPhotos([])
    setError(''); setNotice('')
  }

  async function toggleLandlordPublicPreview() {
    if (landlordPreviewOpen) { Object.values(landlordPreviewPhotoUrls).forEach((url) => URL.revokeObjectURL(url)); setLandlordPreviewPhotoUrls({}); setLandlordPreviewOpen(false); return }
    const oldPhotos = landlordHostelEditor?.photos || []
    if (oldPhotos.length) {
      try {
        const pairs = await Promise.all(oldPhotos.map(async (photo) => {
          const response = await authenticatedApiFetch(`${LANDLORD_HOSTELS_API_URL}?photo=${encodeURIComponent(photo.id)}`)
          if (!response.ok) throw new Error('A saved hostel photo could not be loaded for preview.')
          return [photo.id, URL.createObjectURL(await response.blob())]
        }))
        setLandlordPreviewPhotoUrls(Object.fromEntries(pairs))
      } catch (previewError) { setError(previewError.message); return }
    }
    setLandlordPreviewOpen(true)
  }

  async function addLandlordHostelPhotos(files) {
    const chosen = Array.from(files || [])
    const remaining = 3 - (landlordHostelEditor?.photos?.length || 0) - landlordHostelPhotos.length
    if (chosen.length > remaining) { setError('A hostel listing can have up to 3 photos.'); return }
    try {
      const encoded = await Promise.all(chosen.map(async (file) => {
        if (!file.type.startsWith('image/')) throw new Error('Choose image files for hostel photos.')
        const image = await new Promise((resolve, reject) => { const img = new Image(); const url = URL.createObjectURL(file); img.onload = () => { URL.revokeObjectURL(url); resolve(img) }; img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Could not open ${file.name}.`)) }; img.src = url })
        const scale = Math.min(1, 1400 / Math.max(image.width, image.height)); const canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78))
        if (!blob || blob.size > 800 * 1024) throw new Error(`${file.name} is still too large after compression. Choose a smaller image.`)
        return await encodeUpload(new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' }))
      }))
      setLandlordHostelPhotos((current) => [...current, ...encoded]); setError('')
    } catch (photoError) { setError(photoError.message) }
  }

  async function saveLandlordHostel(event) {
    event.preventDefault(); clearMessages(); setLandlordHostelBusy(true)
    try {
      await landlordHostelsRequest('POST', { ...landlordHostelEditor, new_photos: landlordHostelPhotos })
      const updated = await landlordHostelsRequest('GET'); setLandlordHostels(updated.hostels || []); setLandlordHostelEditor(null); setLandlordHostelPhotos([])
      await refreshLandlordDashboard()
      setNotice('Hostel listing saved successfully.')
    } catch (requestError) { setError(requestError.message || 'Could not save this hostel listing.') }
    finally { setLandlordHostelBusy(false) }
  }

  async function toggleLandlordHostel(hostel) {
    setLandlordHostelBusy(true); clearMessages()
    try { await landlordHostelsRequest('POST', { ...hostel, status: hostel.status === 'published' ? 'hidden' : 'published', new_photos: [] }); const updated = await landlordHostelsRequest('GET'); setLandlordHostels(updated.hostels || []); await refreshLandlordDashboard(); setNotice(hostel.status === 'published' ? 'Hostel listing hidden.' : 'Hostel listing published.') }
    catch (requestError) { setError(requestError.message || 'Could not update listing status.') } finally { setLandlordHostelBusy(false) }
  }

  async function refreshLandlordDashboard() {
    setLandlordDashboardLoading(true)
    setLandlordDashboardError('')
    try { setLandlordDashboard(await landlordManagementRequest('GET')) }
    catch (requestError) { setLandlordDashboardError(requestError.message || 'Could not load accommodation records.') }
    finally { setLandlordDashboardLoading(false) }
  }

  async function updateLandlordDashboard(payload) {
    setLandlordDashboardBusy(true)
    setLandlordDashboardError('')
    setLandlordDashboardNotice('')
    try {
      const result = await landlordManagementRequest('POST', payload)
      setLandlordDashboardNotice(result.message || 'Accommodation record updated.')
      await refreshLandlordDashboard()
    } catch (requestError) { setLandlordDashboardError(requestError.message || 'The accommodation record could not be updated.') }
    finally { setLandlordDashboardBusy(false) }
  }

  const selectedPublicEvent = hubEvents.find((event) => event.id === selectedEventId)
    || (canReviewEventHub ? adminQueue.events.find((event) => event.id === selectedEventId) : null)
    || null
  const eventIsAdminPreview = Boolean(screen === 'eventDetails' && canReviewEventHub && selectedPublicEvent?.status === 'pending_review')
  const eventsForCurrentPage = screen === 'eventDetails' ? (selectedPublicEvent ? [selectedPublicEvent] : []) : hubEvents

  if (!authReady || screen === 'loading') {
    return <Preloader ready={authReady && screen !== 'loading'} onDone={() => setScreen(activeUser ? 'home' : 'signin')} />
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        {managerPortalLogin || ['landlordManager', 'landlordAdmin'].includes(screen) ? <div className="brand-lockup compact manager-topbar-brand"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><span><strong>Chuka Accommodation</strong><small>MANAGER PORTAL</small></span></div> : <Brand compact />}
        <div className="topbar-right">
          {!activeUser && screen === 'signin' && !managerPortalLogin && <div className="auth-account-switch" role="group" aria-label="Choose account sign-in type"><button type="button" className={authAccountType === 'user' ? 'active' : ''} aria-pressed={authAccountType === 'user'} onClick={() => { setAuthAccountType('user'); clearMessages() }}>Community user</button><button type="button" className={authAccountType === 'landlord' ? 'active' : ''} aria-pressed={authAccountType === 'landlord'} onClick={() => { setAuthAccountType('landlord'); clearMessages() }}><img src={publicAsset('hostel-logo.jpg')} alt=""/>Landlord</button></div>}
          {activeUser && appAccountType === 'user' && !['loading', 'signin', 'accountIssue', 'landlord', 'landlordManager', 'landlordAdmin'].includes(screen) && (
            <nav className="primary-nav" aria-label="Main navigation" onClick={(clickEvent) => {
              const clickedSummary = clickEvent.target.closest('summary')
              const clickedDropdown = clickedSummary?.closest('details.nav-dropdown')
              clickEvent.currentTarget.querySelectorAll('details.nav-dropdown[open]').forEach((dropdown) => {
                if (dropdown !== clickedDropdown || !clickedSummary) dropdown.removeAttribute('open')
              })
            }}>
              <details className="nav-dropdown">
                <summary className={`nav-item${['events', 'clubs', 'tickets', 'organizer', 'createEvent', 'clubAdmin'].includes(screen) ? ' active' : ''}`} aria-current={['events', 'clubs', 'createEvent'].includes(screen) ? 'page' : undefined}>
                  <img className="nav-logo events-logo" src={publicAsset('events-logo.jpg')} alt=""/><span>Events, Clubs &amp; Societies</span><span className="nav-dropdown-chevron" aria-hidden="true">⌄</span>
                </summary>
                <div className="nav-dropdown-menu" aria-label="Events menu">
                  <button type="button" className={`nav-dropdown-item${['events', 'eventDetails'].includes(screen) ? ' active' : ''}`} aria-current={['events', 'eventDetails'].includes(screen) ? 'page' : undefined} onClick={(event) => { clearMessages(); closeEventPage(); event.currentTarget.closest('details')?.removeAttribute('open') }}>
                    <img className="nav-logo events-logo" src={publicAsset('events-logo.jpg')} alt=""/><span>Browse Events</span>
                  </button>
                  <button type="button" className={`nav-dropdown-item${screen === 'clubs' ? ' active' : ''}`} aria-current={screen === 'clubs' ? 'page' : undefined} onClick={(event) => { clearMessages(); setScreen('clubs'); event.currentTarget.closest('details')?.removeAttribute('open') }}>
                    <img className="nav-logo" src={publicAsset('community-logo.jpg')} alt=""/><span>Clubs &amp; Societies</span>
                  </button>
                  {myOrganizations.length > 0 && <button type="button" className={`nav-dropdown-item${screen === 'clubAdmin' ? ' active' : ''}`} onClick={(event) => { setSelectedClubId(activeClub?.id || myOrganizations[0].id); setScreen('clubAdmin'); event.currentTarget.closest('details')?.removeAttribute('open') }}><NavIcon name="organizer"/><span>Club administration</span></button>}
                  <button type="button" className={`nav-dropdown-item${screen === 'tickets' ? ' active' : ''}`} aria-current={screen === 'tickets' ? 'page' : undefined} onClick={(event) => { clearMessages(); setScreen('tickets'); event.currentTarget.closest('details')?.removeAttribute('open') }}>
                    <NavIcon name="tickets"/><span>My Tickets</span>
                  </button>
                  <button type="button" className={`nav-dropdown-item${screen === 'createEvent' ? ' active' : ''}`} aria-current={screen === 'createEvent' ? 'page' : undefined} onClick={(event) => { clearMessages(); openIndependentEventForm(); event.currentTarget.closest('details')?.removeAttribute('open') }}>
                    <NavIcon name="organizer"/><span>Create an event</span>
                  </button>
                  <button type="button" className={`nav-dropdown-item${screen === 'organizer' ? ' active' : ''}`} aria-current={screen === 'organizer' ? 'page' : undefined} onClick={(event) => { clearMessages(); setScreen('organizer'); event.currentTarget.closest('details')?.removeAttribute('open') }}>
                    <NavIcon name="organizer"/><span>Register a club or society</span>
                  </button>
                </div>
              </details>
              <button type="button" className={`nav-item${['student', 'studentHome'].includes(screen) ? ' active' : ''}`} onClick={() => { clearMessages(); setScreen(profileSaved ? 'studentHome' : 'student') }} aria-current={['student', 'studentHome'].includes(screen) ? 'page' : undefined} aria-label="Chuka Comrades Student">
                <span className="nav-avatar" aria-hidden="true">
                  {photoPreview || activeUser.photo ? <img src={photoPreview || activeUser.photo} alt=""/> : <NavIcon name="student"/>}
                </span><span>Chuka Comrades Student</span>
              </button>
              {(isAccommodationManager || myOrganizations.length > 0 || isSokoAgentAdmin) && <details className="nav-dropdown admin-nav-dropdown">
                <summary className={`nav-item${['landlordAdmin', 'clubApproval', 'clubAdmin', 'sokoAgent', 'eventsAgent'].includes(screen) ? ' active' : ''}`}><NavIcon name="settings"/><span>Admin</span><span className="nav-dropdown-chevron" aria-hidden="true">⌄</span></summary>
                <div className="nav-dropdown-menu" aria-label="Admin menu">
                  {isAccommodationManager && <button type="button" className={`nav-dropdown-item${screen === 'landlordAdmin' ? ' active' : ''}`} onClick={(event) => { void openLandlordActivationPortal(); event.currentTarget.closest('details')?.removeAttribute('open') }}><NavIcon name="organizer"/><span>Landlord activation</span></button>}
                  {isSokoAgentAdmin && <button type="button" className={`nav-dropdown-item${screen === 'sokoAgent' ? ' active' : ''}`} onClick={(event) => { clearMessages(); setScreen('sokoAgent'); event.currentTarget.closest('details')?.removeAttribute('open') }}><NavIcon name="sokoAgent"/><span>Soko WhatsApp agent</span></button>}
                  {isSokoAgentAdmin && <button type="button" className={`nav-dropdown-item${screen === 'eventsAgent' ? ' active' : ''}`} onClick={(event) => { clearMessages(); setScreen('eventsAgent'); event.currentTarget.closest('details')?.removeAttribute('open') }}><NavIcon name="sokoAgent"/><span>Events WhatsApp agent</span></button>}
                  {myOrganizations.length > 0 && <button type="button" className={`nav-dropdown-item${screen === 'clubAdmin' ? ' active' : ''}`} onClick={(event) => { setSelectedClubId(activeClub?.id || myOrganizations[0].id); setScreen('clubAdmin'); event.currentTarget.closest('details')?.removeAttribute('open') }}><NavIcon name="organizer"/><span>Club administration</span></button>}
                </div>
              </details>}
              <details className="nav-dropdown">
                <summary className={`nav-item${['home', 'hostels', 'digitalTwin'].includes(screen) ? ' active' : ''}`} aria-label="Chuka Community menu">
                  <img className="nav-logo community-nav-logo" src={publicAsset('community-logo.jpg')} alt=""/><span>Chuka Community</span><span className="nav-dropdown-chevron" aria-hidden="true">⌄</span>
                </summary>
                <div className="nav-dropdown-menu community-nav-menu" aria-label="Chuka Community menu">
                  <button type="button" className="nav-dropdown-item" onClick={(event) => { clearMessages(); setScreen('home'); event.currentTarget.closest('details')?.removeAttribute('open') }} aria-current={screen === 'home' ? 'page' : undefined}><NavIcon name="community"/><span>Community Feed</span></button>
                  <button type="button" className={`nav-dropdown-item${screen === 'digitalTwin' ? ' active' : ''}`} onClick={(event) => { clearMessages(); setScreen('digitalTwin'); event.currentTarget.closest('details')?.removeAttribute('open') }} aria-current={screen === 'digitalTwin' ? 'page' : undefined}><NavIcon name="map"/><span>Chuka Digital Twin</span></button>
                  <button type="button" className={`nav-dropdown-item${screen === 'soko' ? ' active' : ''}`} onClick={(event) => { clearMessages(); setScreen('soko'); event.currentTarget.closest('details')?.removeAttribute('open') }} aria-current={screen === 'soko' ? 'page' : undefined}><NavIcon name="community"/><span>Chuka Soko</span></button>
                  <button type="button" className={`nav-dropdown-item${screen === 'hostels' ? ' active' : ''}`} aria-current={screen === 'hostels' ? 'page' : undefined} onClick={(event) => { clearMessages(); setScreen('hostels'); event.currentTarget.closest('details')?.removeAttribute('open') }}><NavIcon name="community"/><span>Chuka Hostels</span></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Chuka Gigs Platform</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Chuka Premier League</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Chuka eFootball Zone</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Chuka Trends</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Chuka Politics</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Student Needs</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Lost &amp; Found</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <button type="button" className="nav-dropdown-item" disabled title="This module is not connected in this build yet"><NavIcon name="community"/><span>Student Requests</span><small className="nav-dropdown-coming">Coming soon</small></button>
                  <a className="nav-dropdown-item" href="https://www.google.com/maps/search/?api=1&amp;query=Chuka+University" target="_blank" rel="noopener noreferrer"><NavIcon name="community"/><span>Chuka Maps</span></a>
                </div>
              </details>
            </nav>
          )}
          {activeUser && appAccountType === 'user' && !['loading', 'signin', 'accountIssue', 'landlord', 'landlordManager', 'landlordAdmin'].includes(screen) && (
            <button type="button" className="topbar-profile" title="Open profile settings" aria-label="Open profile settings" onClick={() => { clearMessages(); setScreen('settings') }}>
              <span className="topbar-avatar">
                {photoPreview ? <img src={photoPreview} alt="Your profile" /> : activeUser.photo ? <img src={activeUser.photo} alt="Your Google profile" /> : <GoogleMark />}
              </span>
              <span className="topbar-profile-name">{activeUser.name || activeUser.email}</span>
            </button>
          )}
          {activeUser && <button className="text-button" onClick={handleSignOut} disabled={busy}>Sign out</button>}
        </div>
      </header>

      {screen === 'landlord' && activeUser && appAccountType === 'landlord' ? (
        <section className="landlord-portal-page">
          <div className="landlord-portal-shell">
            <header className="landlord-portal-heading"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><div><span>CHUKA COMRADES ACCOMMODATION</span><h1>Landlord portal</h1><p>Register your hostel and submit documents for the Student Accommodation Manager to review.</p></div></header>
            <section className="landlord-profile-summary" aria-label="Landlord account profile"><span className="landlord-profile-avatar">{landlordProfilePhotoPreview ? <img src={landlordProfilePhotoPreview} alt="Landlord profile"/> : <strong>{(landlordProfile.fullName || activeUser.name || 'L').slice(0, 1).toUpperCase()}</strong>}</span><span className="landlord-profile-identity"><strong>{landlordProfile.fullName || activeUser.name || 'Landlord'}</strong><small>{landlordProfile.email || activeUser.email}</small><small>{landlordProfile.phone || 'Add a phone number'}{landlordProfile.whatsappNumber ? ` · WhatsApp ${landlordProfile.whatsappNumber}` : ''}</small></span><button type="button" className="outline-button" onClick={() => { clearMessages(); setLandlordProfileOpen((open) => !open) }}>{landlordProfileOpen ? 'Close profile editor' : 'Edit profile'}</button></section>
            {landlordProfileOpen && <form className="landlord-profile-editor" onSubmit={saveLandlordProfile}><div className="landlord-profile-editor-heading"><div><span className="eyebrow">LANDLORD ACCOUNT</span><h2>Edit your profile</h2><p>These details help students and the accommodation team contact you.</p></div><span className="landlord-profile-editor-avatar">{landlordProfilePhotoPreview ? <img src={landlordProfilePhotoPreview} alt="Profile preview"/> : <strong>{(landlordProfile.fullName || 'L').slice(0, 1).toUpperCase()}</strong>}</span></div><label className="landlord-profile-photo">Change profile image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; if (file && file.size > 5 * 1024 * 1024) { setError('Choose an image up to 5 MB.'); event.target.value = ''; return } if (file && !['image/jpeg','image/png','image/webp'].includes(file.type)) { setError('Use a JPG, PNG, or WEBP image.'); event.target.value = ''; return } setLandlordProfileFile(file); setLandlordProfilePhotoPreview(file ? URL.createObjectURL(file) : landlordProfile.avatarUrl); setError('') }}/><small>JPG, PNG, or WEBP · up to 5 MB</small></label><div className="landlord-profile-fields"><label>Full name<input required maxLength={180} value={landlordProfile.fullName} onChange={(event) => setLandlordProfile((current) => ({ ...current, fullName: event.target.value }))}/></label><label>Email address<input required type="email" autoComplete="email" value={landlordProfile.email} onChange={(event) => setLandlordProfile((current) => ({ ...current, email: event.target.value }))}/><small>Changing email sends a verification link to the new address.</small></label><label>Phone number<input required type="tel" maxLength={40} value={landlordProfile.phone} onChange={(event) => setLandlordProfile((current) => ({ ...current, phone: event.target.value }))}/></label><label>WhatsApp number<input required type="tel" maxLength={40} value={landlordProfile.whatsappNumber} onChange={(event) => setLandlordProfile((current) => ({ ...current, whatsappNumber: event.target.value }))}/></label></div>{error && <p className="form-message error-message" role="alert">{error}</p>}<button className="primary-button" type="submit" disabled={landlordProfileBusy}>{landlordProfileBusy ? 'Saving profile…' : 'Save landlord profile'}</button></form>}
            <details className="landlord-password-details"><summary>Password and sign-in security</summary><section className="account-link-panel"><strong>{firebaseUser.providerData.some((provider) => provider.providerId === 'password') || passwordLinked ? 'Change landlord password' : 'Add password sign-in'}</strong><p>{firebaseUser.providerData.some((provider) => provider.providerId === 'password') || passwordLinked ? 'After Firebase confirms a password change, we’ll send a security notice to your saved WhatsApp number.' : 'Add a password to this Google account. We’ll send a security notice to your saved WhatsApp number.'}</p>{firebaseUser.providerData.some((provider) => provider.providerId === 'password') || passwordLinked ? <><label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Enter current password"/></label><label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters"/></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} placeholder="Enter the new password again"/></label><button className="primary-button" type="button" onClick={handleChangePassword} disabled={busy}>{busy ? 'Please wait…' : 'Change password'}</button></> : <><label>New password<input type="password" autoComplete="new-password" minLength={8} value={linkPassword} onChange={(event) => setLinkPassword(event.target.value)} placeholder="At least 8 characters"/></label><label>Confirm password<input type="password" autoComplete="new-password" minLength={8} value={confirmLinkPassword} onChange={(event) => setConfirmLinkPassword(event.target.value)} placeholder="Enter the password again"/></label><button className="primary-button" type="button" onClick={handleLinkEmailPassword} disabled={busy}>{busy ? 'Please wait…' : 'Add password to this account'}</button></>}</section></details>
            {notice && <p className="form-message success-message" role="status">{notice}</p>}
            {landlordApplication?.status === 'pending' ? <section className="landlord-application-status"><span className="landlord-status-badge">PENDING REVIEW</span><h2>Your verification request is with the Accommodation Manager</h2><p>We’ll review your identity and property authorization documents. Your hostel won’t be listed until it has been approved.</p><dl><div><dt>Hostel</dt><dd>{landlordApplication.hostel_name}</dd></div><div><dt>Location</dt><dd>{landlordApplication.area} · {landlordApplication.landmark}</dd></div><div><dt>Submitted</dt><dd>{landlordApplication.submitted_at || 'Just now'}</dd></div></dl>{landlordApplication.manager_notes && <p className="landlord-manager-note">Manager note: {landlordApplication.manager_notes}</p>}</section> : landlordApplication?.status === 'approved' ? <>
              <LandlordDashboard hostels={landlordHostels} data={landlordDashboard} loading={landlordDashboardLoading} error={landlordDashboardError} notice={landlordDashboardNotice} onRefresh={() => void refreshLandlordDashboard()} onAction={updateLandlordDashboard} busy={landlordDashboardBusy}/>
              <section className="landlord-hostel-manager"><header><div><span className="landlord-status-badge approved">VERIFIED LANDLORD</span><h2>Your hostel listings</h2><p>Add accommodation details and keep room availability up to date for students.</p></div><button type="button" className="primary-button" disabled={landlordHostelsLoading || landlordHostelBusy} onClick={() => newLandlordHostelDraft()}>＋ Add hostel</button></header>
                {error && <p className="form-message error-message" role="alert">{error}</p>}{notice && <p className="form-message success-message" role="status">{notice}</p>}
                {landlordHostelsLoading ? <p className="hub-empty">Loading your hostel listings…</p> : landlordHostels.length === 0 ? <div className="hub-empty-card"><span className="hub-empty-icon">⌂</span><h3>No hostel listings yet</h3><p>Your verification is complete. Add a hostel to share its location, room types, facilities, rules and photos.</p></div> : <div className="landlord-hostel-list">{landlordHostels.map((hostel) => <article className="landlord-hostel-card" key={hostel.id}><div><span className={`landlord-status-badge ${hostel.status === 'published' ? 'approved' : ''}`}>{hostel.status === 'published' ? 'PUBLISHED' : 'HIDDEN'}</span><h3>{hostel.hostel_name}</h3><p>{hostel.area} · {hostel.landmark}{hostel.walking_minutes ? ` · ${hostel.walking_minutes} min walk` : ''}</p><small>{(hostel.rooms || []).map((room) => `${room.type}: KSh ${Number(room.rent_kes).toLocaleString()}/${room.period}`).join(' · ')}</small><small>{(hostel.photos || []).length} of 3 photos</small></div><div className="landlord-hostel-actions"><button type="button" className="outline-button" disabled={landlordHostelBusy} onClick={() => newLandlordHostelDraft(hostel)}>Edit</button><button type="button" className="outline-button" disabled={landlordHostelBusy} onClick={() => void toggleLandlordHostel(hostel)}>{hostel.status === 'published' ? 'Hide listing' : 'Publish'}</button></div></article>)}</div>}
              </section>
              {landlordHostelEditor && <form className="landlord-application-form landlord-hostel-editor" onSubmit={saveLandlordHostel}>
                <div className="landlord-form-heading"><span className="eyebrow">HOSTEL DETAILS</span><h2>{landlordHostelEditor.id ? 'Edit hostel listing' : 'Add a hostel'}</h2><p>Keep the details accurate so students can compare rooms and contact you.</p></div>
                <div className="landlord-preview-control"><button type="button" className="outline-button" onClick={() => void toggleLandlordPublicPreview()}>{landlordPreviewOpen ? 'Close student preview' : 'Preview as a student'}</button></div>
                {landlordPreviewOpen && <section className="landlord-public-preview"><div><span className="eyebrow">STUDENT VIEW</span><h3>Public listing preview</h3><p>Students only see listings after you publish them. Your number appears only when you enable contact visibility.</p></div><HostelListingCard hostel={{ ...landlordHostelEditor, photos: [...(landlordHostelEditor.photos || []).map((photo) => ({ ...photo, url: landlordPreviewPhotoUrls[photo.id] || '' })), ...landlordHostelPhotos.map((photo, index) => ({ id: `new-${index}`, name: photo.name, url: `data:${photo.mime};base64,${photo.data}` }))] }}/></section>}
                <div className="landlord-form-grid"><label>Hostel name<input required maxLength={180} value={landlordHostelEditor.hostel_name} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, hostel_name: e.target.value }))}/></label><label>Area / neighbourhood<input required maxLength={180} value={landlordHostelEditor.area} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, area: e.target.value }))}/></label><label>Nearby landmark<input required maxLength={180} value={landlordHostelEditor.landmark} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, landmark: e.target.value }))}/></label><label>Walking time to campus (minutes)<input type="number" min="0" max="999" value={landlordHostelEditor.walking_minutes ?? ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, walking_minutes: e.target.value }))}/></label><label className="landlord-map-field">Google Maps location<input required type="url" value={landlordHostelEditor.location_url} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, location_url: e.target.value }))} placeholder="https://maps.app.goo.gl/…"/></label><label>Description<textarea maxLength={5000} rows="3" value={landlordHostelEditor.description || ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, description: e.target.value }))} placeholder="Describe the property and nearby services"/></label><label>House rules<textarea maxLength={5000} rows="3" value={landlordHostelEditor.house_rules || ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, house_rules: e.target.value }))} placeholder="Quiet hours, visitors, shared room expectations…"/></label><label>Landlord contact number<input required type="tel" maxLength={40} value={landlordHostelEditor.phone} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, phone: e.target.value }))}/></label></div>
                <label className="landlord-checkbox"><input type="checkbox" checked={Boolean(Number(landlordHostelEditor.show_phone))} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, show_phone: e.target.checked ? 1 : 0 }))}/> Show my phone number to students</label>
                <div className="landlord-editor-section"><h3>Room types &amp; room numbers</h3><p className="landlord-room-help">Set rent, deposit, and billing schedule per room type. Each student will receive an individual payment ledger and room assignment.</p>{(landlordHostelEditor.rooms || []).map((room, index) => <div className="landlord-room-row" key={index}><label>Room type<input required maxLength={100} value={room.type} placeholder="e.g. single, bedsitter, shared" onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, type: e.target.value } : r) }))}/></label><label>Rent (KSh)<input required type="number" min="0" value={room.rent_kes} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, rent_kes: e.target.value } : r) }))}/></label><label>Deposit (KSh)<input required type="number" min="0" value={room.deposit_kes ?? ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, deposit_kes: e.target.value } : r) }))}/></label><label>Sharing capacity<select value={room.sharing_capacity || 1} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, sharing_capacity: Number(e.target.value) } : r) }))}>{[1,2,3,4,5,6,7,8].map((capacity) => <option key={capacity} value={capacity}>{capacity} {capacity === 1 ? 'student' : 'students'}</option>)}</select></label><label>Rent period<select value={room.period || 'month'} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, period: e.target.value } : r) }))}><option value="month">Per month</option><option value="semester">Per semester</option></select></label>{room.period === 'month' && <label>Monthly rent due day<input required type="number" min="1" max="28" value={room.monthly_due_day ?? 5} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, monthly_due_day: e.target.value } : r) }))}/><small>Day of each month (1–28)</small></label>}{room.period === 'semester' && <div className="landlord-semester-fields"><label>Semester name<input required maxLength={120} value={room.semester_label || ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, semester_label: e.target.value } : r) }))} placeholder="e.g. Semester 1, 2026/27"/></label><label>Starts<input type="date" value={room.semester_start || ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, semester_start: e.target.value } : r) }))}/></label><label>Ends<input type="date" value={room.semester_end || ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, semester_end: e.target.value } : r) }))}/></label><label>Rent due date<input required type="date" value={room.semester_due_date || ''} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, semester_due_date: e.target.value } : r) }))}/></label></div>}<label className="landlord-room-identifiers">Room numbers / identifiers<textarea required rows="3" value={(room.identifiers || []).join('\n')} onChange={(e) => { const identifiers = e.target.value.split(/[\r\n,;]+/).map((value) => value.trim()).filter(Boolean); setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.map((r, i) => i === index ? { ...r, identifiers } : r) })) }} placeholder={'A01\nA02\nA03'}/><small>Paste a list or enter one real room number per line.</small></label><span className="landlord-room-inventory-count">{(room.identifiers || []).length} room{(room.identifiers || []).length === 1 ? '' : 's'} identified</span>{landlordHostelEditor.rooms.length > 1 && <button type="button" className="outline-button" onClick={() => setLandlordHostelEditor((d) => ({ ...d, rooms: d.rooms.filter((_, i) => i !== index) }))}>Remove type</button>}</div>)}{landlordHostelEditor.rooms.length < 8 && <button type="button" className="outline-button" onClick={() => setLandlordHostelEditor((d) => ({ ...d, rooms: [...d.rooms, { type: '', rent_kes: '', deposit_kes: '', sharing_capacity: 1, period: 'month', semester_label: '', semester_start: '', semester_end: '', semester_due_date: '', monthly_due_day: 5, identifiers: [] }] }))}>＋ Add room type</button>}</div>
                <div className="landlord-editor-section"><h3>Facilities</h3><div className="landlord-amenities-grid">{[['water','Water'],['electricity','Electricity'],['wifi','WiFi'],['security','Security'],['bed','Bed'],['chair','Chair'],['table','Table']].map(([key,label]) => <label key={key}>{label}<select value={landlordHostelEditor.amenities?.[key] || 'none'} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, amenities: { ...d.amenities, [key]: e.target.value } }))}><option value="included">Included in rent</option><option value="extra">Available at extra cost</option><option value="none">Not provided</option></select></label>)}</div></div>
                <div className="landlord-editor-section"><h3>Hostel photos <small>Up to 3 photos</small></h3><label className="landlord-photo-picker">Add photos<input type="file" accept="image/*" multiple onChange={(e) => { void addLandlordHostelPhotos(e.target.files); e.target.value = '' }}/></label><div className="landlord-photo-list">{(landlordHostelEditor.photos || []).map((photo) => <span key={photo.id}>{photo.name}<button type="button" aria-label={`Remove ${photo.name}`} onClick={() => setLandlordHostelEditor((d) => ({ ...d, photos: d.photos.filter((p) => p.id !== photo.id) }))}>×</button></span>)}{landlordHostelPhotos.map((photo, i) => <span key={`${photo.name}-${i}`}>{photo.name}<button type="button" aria-label={`Remove ${photo.name}`} onClick={() => setLandlordHostelPhotos((current) => current.filter((_, index) => index !== i))}>×</button></span>)}</div></div>
                <label className="landlord-editor-status">Listing visibility<select value={landlordHostelEditor.status || 'published'} onChange={(e) => setLandlordHostelEditor((d) => ({ ...d, status: e.target.value }))}><option value="published">Published for students</option><option value="hidden">Hidden from students</option></select></label>
                {error && <p className="form-message error-message" role="alert">{error}</p>}<div className="landlord-review-actions"><button type="button" className="outline-button" onClick={() => setLandlordHostelEditor(null)}>Cancel</button><button type="submit" className="primary-button" disabled={landlordHostelBusy}>{landlordHostelBusy ? 'Saving…' : 'Save hostel listing'}</button></div>
              </form>}
            </> : <form className="landlord-application-form" onSubmit={handleLandlordApplicationSubmit}>
              <div className="landlord-form-heading"><span className="eyebrow">LANDLORD VERIFICATION</span><h2>Tell us about your hostel</h2><p>Submit your contact and property location with verification documents. These documents are stored privately for manager review.</p></div>
              <div className="landlord-account-summary"><span><small>LANDLORD</small><strong>{firebaseUser.displayName || profile.fullName}</strong></span><span><small>EMAIL</small><strong>{firebaseUser.email}</strong></span></div>
              <div className="landlord-form-grid"><label>Phone / WhatsApp number<input required type="tel" maxLength={40} value={landlordForm.phone} onChange={(event) => setLandlordForm((current) => ({ ...current, phone: event.target.value }))} placeholder="0712 345 678"/></label><label>Hostel name<input required maxLength={180} value={landlordForm.hostelName} onChange={(event) => setLandlordForm((current) => ({ ...current, hostelName: event.target.value }))} placeholder="Hostel or property name"/></label><label>Area / neighbourhood<input required maxLength={180} value={landlordForm.area} onChange={(event) => setLandlordForm((current) => ({ ...current, area: event.target.value }))} placeholder="e.g. Ndagani"/></label><label>Nearby landmark<input required maxLength={180} value={landlordForm.landmark} onChange={(event) => setLandlordForm((current) => ({ ...current, landmark: event.target.value }))} placeholder="Nearby road, shop or campus gate"/></label><label className="landlord-map-field">Google Maps location link<input required type="url" value={landlordForm.locationUrl} onChange={(event) => setLandlordForm((current) => ({ ...current, locationUrl: event.target.value }))} placeholder="https://maps.app.goo.gl/…"/></label></div>
              <div className="landlord-document-fields"><label>Government ID<input required type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; if (file && file.size > 2 * 1024 * 1024) { setError('Each verification document must be 2 MB or smaller.'); event.target.value = ''; return } setLandlordIdFile(file); setError('') }}/><small>PDF, JPG, PNG or WEBP · up to 2 MB</small></label><label>Proof of ownership or authorization<input required type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; if (file && file.size > 2 * 1024 * 1024) { setError('Each verification document must be 2 MB or smaller.'); event.target.value = ''; return } setLandlordProofFile(file); setError('') }}/><small>Title/ownership document or signed management authorization</small></label></div>
              {error && <p className="form-message error-message" role="alert">{error}</p>}{notice && <p className="form-message success-message" role="status">{notice}</p>}
              <button className="primary-button" type="submit" disabled={landlordSubmitting}>{landlordSubmitting ? 'Sending for review…' : 'Submit for manager review'}</button>
            </form>}
          </div>
        </section>
      ) : screen === 'landlordManager' && activeUser && appAccountType === 'user' && isAccommodationManager ? (
        <AccommodationManagerDashboard request={landlordAdminRequest} logoUrl={publicAsset('chukalogo.png')} onOpenApplications={() => { void openLandlordActivationPortal() }}/>
      ) : screen === 'landlordAdmin' && activeUser && appAccountType === 'user' && isAccommodationManager ? (
        <section className="hub-page landlord-activation-page">
          <div className="hub-heading landlord-activation-heading"><div><span className="eyebrow">CHUKA COMRADES ACCOMMODATION</span><h1>Landlord activation</h1><p>Review landlord identity and hostel authorization documents before activation.</p></div><div className="manager-approval-heading-actions"><label>Applications<select value={landlordQueueFilter} onChange={(event) => { const next = event.target.value; setLandlordQueueFilter(next); void refreshLandlordApplications(next) }}><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Returned</option><option value="all">All applications</option></select></label><button className="outline-button" type="button" onClick={() => setScreen('landlordManager')}>← Accommodation overview</button></div></div>
          {landlordQueueError && <p className="form-message error-message hub-message" role="alert">{landlordQueueError}</p>}
          {landlordQueueNotice && <p className="form-message success-message hub-message" role="status">{landlordQueueNotice}</p>}
          {landlordQueueLoading ? <p className="hub-empty">Loading landlord applications…</p> : landlordApplications.length === 0 ? <div className="hub-empty-card"><span className="hub-empty-icon">⌂</span><h2>No applications in this view</h2><p>New landlord verification submissions will appear here for review.</p></div> : <div className="landlord-review-list">{landlordApplications.map((application) => <article className="landlord-review-card" key={application.firebase_uid}>
            <header><div><span className={`landlord-status-badge ${application.status}`}>{application.status === 'pending' ? 'PENDING REVIEW' : application.status.toUpperCase()}</span><h2>{application.hostel_name}</h2><p>{application.full_name} · <a href={`mailto:${application.email}`}>{application.email}</a> · <a href={`tel:${application.phone}`}>{application.phone}</a></p></div><small>Submitted {application.submitted_at || 'recently'}</small></header>
            <div className="landlord-review-details"><span><small>AREA</small><strong>{application.area}</strong></span><span><small>LANDMARK</small><strong>{application.landmark}</strong></span><a href={application.location_url} target="_blank" rel="noopener noreferrer">Open hostel location ↗</a></div>
            <div className="landlord-review-documents"><button type="button" className="outline-button" onClick={() => void openLandlordVerificationDocument(application.firebase_uid, 'id')}>View government ID · {application.id_document_name}</button><button type="button" className="outline-button" onClick={() => void openLandlordVerificationDocument(application.firebase_uid, 'proof')}>View ownership proof · {application.proof_document_name}</button></div>
            <label className="landlord-review-note">Review note<textarea maxLength={2000} value={landlordReviewNotes[application.firebase_uid] ?? application.manager_notes ?? ''} onChange={(event) => setLandlordReviewNotes((current) => ({ ...current, [application.firebase_uid]: event.target.value }))} placeholder="Tell the landlord what to fix if you return the application."/></label>
            <div className="landlord-review-actions"><button type="button" className="outline-button" disabled={landlordReviewBusy} onClick={() => void reviewLandlordApplication(application.firebase_uid, 'rejected')}>Return for changes</button><button type="button" className="primary-button" disabled={landlordReviewBusy} onClick={() => void reviewLandlordApplication(application.firebase_uid, 'approved')}>{landlordReviewBusy ? 'Saving…' : 'Approve landlord'}</button></div>
          </article>)}</div>}
        </section>
      ) : screen === 'clubApproval' && activeUser && canReviewEventHub ? (
        <section className="hub-page club-approval-page">
          <div className="hub-heading"><div><span className="eyebrow">EVENTS &amp; CLUBS ADMIN</span><h1>Club activation</h1><p>Club registrations activate automatically after the KSh 1,500 monthly subscription is confirmed by Paystack.</p></div><button className="outline-button" type="button" onClick={() => void loadEventHub()} disabled={eventHubBusy}>{eventHubBusy ? 'Refreshing…' : 'Refresh status'}</button></div>
          {eventHubError && <p className="form-message error-message hub-message" role="alert">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message" role="status">{eventHubNotice}</p>}
          <section className="admin-review-panel club-approval-list"><h2>Automatic club activation</h2>
            <div className="hub-empty-card"><span className="hub-empty-icon">✓</span><h2>No manual approval is needed</h2><p>After a club representative completes registration and pays the monthly subscription, the club is created, activated, and listed automatically.</p></div>
          </section>
        </section>
      ) : screen === 'clubAdmin' && activeUser && activeClub ? (
        <section className="hub-page club-admin-page">
          <div className="hub-heading"><div><span className="eyebrow">CLUB MANAGER WORKSPACE</span><h1>Club administration</h1><p>Manage your club’s profile, leadership, updates, events and ticket registrations.</p></div><div className="club-admin-heading-actions">{myOrganizations.length > 1 && <label>Club<select value={activeClub.id} onChange={(event) => { setSelectedClubId(event.target.value); setEventForm((current) => ({ ...current, organizationId: event.target.value })) }}>{myOrganizations.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></label>}<button className="outline-button" type="button" onClick={() => setScreen('clubs')}>View Clubs &amp; Societies</button></div></div>
          {eventHubError && <p className="form-message error-message hub-message" role="alert">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message" role="status">{eventHubNotice}</p>}
          <header className="club-admin-cover"><div className="club-admin-brandmark">{activeClub.logoUrl ? <img src={clubImageSource(activeClub.logoUrl)} alt={`${activeClub.name} logo`}/> : <span>{activeClub.name.slice(0, 1)}</span>}</div><div className="club-admin-identity"><span className="event-category">{activeClub.type?.replaceAll('_', ' ') || 'Student club'}</span><h2>{activeClub.name}</h2><p>{activeClub.description || 'Your club page is ready. Share updates and events with students.'}</p><small>Chuka University · Manager role: {activeClub.viewerRole || 'owner'}</small></div></header>
          <div className="club-admin-stats"><span><strong>{activeClub.followerCount || 0}</strong><small>Followers</small></span><span><strong>{activeClub.posts?.length || 0}</strong><small>Updates</small></span><span><strong>{activeClub.events?.length || 0}</strong><small>Events</small></span><span><strong>{(activeClub.events || []).reduce((sum, item) => sum + Number(item.ticketCount || 0), 0)}</strong><small>Tickets claimed</small></span></div>
          {(activeClub.viewerRole === 'owner' || (activeClub.viewerPermissions || []).includes('view_finances')) && <section className="club-admin-section club-finance-summary"><div className="club-admin-section-heading"><div><span className="eyebrow">TICKET SALES</span><h2>Club money overview</h2></div></div><div><span><small>Gross ticket sales</small><strong>KSh {(activeClub.events || []).reduce((sum, item) => sum + Number(item.grossTicketSalesKes || 0), 0).toLocaleString()}</strong></span><span><small>Chuka Comrades commission</small><strong>KSh {(activeClub.events || []).reduce((sum, item) => sum + Number(item.platformCommissionKes || 0), 0).toLocaleString()}</strong></span><span><small>Club share (90%)</small><strong>KSh {(activeClub.events || []).reduce((sum, item) => sum + Number(item.organizerShareKes || 0), 0).toLocaleString()}</strong></span><span><small>Referral rewards outstanding</small><strong>KSh {(activeClub.events || []).reduce((sum, item) => sum + Number(item.referralRewardDueKes || 0), 0).toLocaleString()}</strong></span></div><p className="role-review-note">Paystack settles the club share to its connected bank account. The 10% platform commission pays the Paystack processing fee first. Referral rewards are paid by the club from its share.</p></section>}
          {activeClub.viewerRole === 'owner' && <section className={`event-payment-details club-renewal-notice${activeClub.subscriptionExpiresAt && Date.parse(activeClub.subscriptionExpiresAt) <= Date.now() ? ' is-expired' : ''}`}><strong>Club subscription · KSh 1,500 per month</strong><small>{activeClub.subscriptionExpiresAt && Date.parse(activeClub.subscriptionExpiresAt) > Date.now() ? `Active until ${eventDate(activeClub.subscriptionExpiresAt)}. Your subscription will not renew automatically.` : 'Expired. Pay manually to renew and create club events again.'}</small><span>We’ll send a WhatsApp reminder before expiry. No automatic payment will be taken.</span><button className="outline-button" type="button" disabled={eventHubBusy} onClick={() => void renewClubSubscription(activeClub)}>{eventHubBusy ? 'Opening Paystack…' : 'Pay or renew subscription'}</button></section>}
          {(activeClub.viewerRole === 'owner' || (activeClub.viewerPermissions || []).includes('edit_profile')) && <details className="club-edit-details"><summary>Edit club details</summary><form className="club-edit-form" onSubmit={handleClubUpdateSubmit}><div className="field-row"><label>Club name<input required maxLength={120} value={clubEditForm.name} onChange={(event) => setClubEditForm((current) => ({ ...current, name: event.target.value }))}/></label><label>Organization type<select value={clubEditForm.type} onChange={(event) => setClubEditForm((current) => ({ ...current, type: event.target.value }))}><option value="club">Club</option><option value="society">Society</option><option value="department">Department</option><option value="student_initiative">Student initiative</option></select></label></div><label>Description<textarea maxLength={2000} value={clubEditForm.description} onChange={(event) => setClubEditForm((current) => ({ ...current, description: event.target.value }))} placeholder="Tell students about the club"/></label><div className="field-row"><label>Contact email<input type="email" maxLength={180} value={clubEditForm.contactEmail} onChange={(event) => setClubEditForm((current) => ({ ...current, contactEmail: event.target.value }))}/></label><label>Contact phone<input type="tel" maxLength={40} value={clubEditForm.contactPhone} onChange={(event) => setClubEditForm((current) => ({ ...current, contactPhone: event.target.value }))}/></label></div><ClubSocialLinksEditor links={clubEditForm.socialLinks} onChange={(socialLinks) => setClubEditForm((current) => ({ ...current, socialLinks }))}/><label>Replace club logo (optional)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; setClubEditForm((current) => ({ ...current, logoFile: file, logoPreview: file ? URL.createObjectURL(file) : current.logoPreview })) }}/></label>{clubEditForm.logoPreview && <img className="club-logo-preview" src={clubImageSource(clubEditForm.logoPreview)} alt="Club logo preview"/>}<div className="club-edit-leaders-heading"><strong>Leadership team</strong><button type="button" className="outline-button" onClick={() => setClubEditForm((current) => current.leaders.length >= 12 ? current : ({ ...current, leaders: [...current.leaders, { id: '', name: '', email: '', position: '', photoFile: null, photoUrl: '', photoPreview: '' }] }))} disabled={clubEditForm.leaders.length >= 12}>Add leader</button></div>{clubEditForm.leaders.map((leader, index) => <div className="club-edit-leader" key={leader.id || `new-${index}`}><div className="club-edit-leader-heading"><strong>Leader {index + 1}</strong>{clubEditForm.leaders.length > 1 && <button type="button" className="student-save-link" onClick={() => setClubEditForm((current) => ({ ...current, leaders: current.leaders.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}</div><div className="field-row"><label>Name<input required maxLength={100} value={leader.name} onChange={(event) => setClubEditForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item) }))}/></label><label>Leader email for admin access<input required={!leader.id} type="email" maxLength={180} value={leader.email || ''} onChange={(event) => setClubEditForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, email: event.target.value } : item) }))} placeholder="leader@example.com"/><small>New leaders accept an invitation using this email address.</small></label><label>Position<input required maxLength={80} value={leader.position} onChange={(event) => setClubEditForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, position: event.target.value } : item) }))} placeholder="Custom title"/></label></div><label>Replace leader photo (optional for existing leaders)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; setClubEditForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, photoFile: file, photoPreview: file ? URL.createObjectURL(file) : item.photoPreview } : item) })) }}/></label>{leader.photoPreview && <img className="club-leader-preview" src={clubImageSource(leader.photoPreview)} alt={`${leader.name || 'Leader'} preview`}/>}</div>)}<button className="primary-button" type="submit" disabled={eventHubBusy}>{eventHubBusy ? 'Saving…' : 'Save club details'}</button></form></details>}
          <section className="club-admin-section"><div className="club-admin-section-heading"><div><span className="eyebrow">LEADERSHIP</span><h2>Club leaders</h2></div></div>{activeClub.leaders?.length ? <div className="club-admin-leaders">{activeClub.leaders.map((leader) => <article className="club-admin-leader-card" key={`${leader.name}-${leader.position}`}>{leader.photoUrl ? <img src={clubImageSource(leader.photoUrl)} alt={leader.name}/> : <span className="club-admin-leader-fallback">{leader.name.slice(0, 1)}</span>}<div><strong>{leader.name}</strong><small>{leader.position}</small></div></article>)}</div> : <p className="hub-empty">No leadership information has been added yet.</p>}</section>
          {activeClub.viewerRole === 'owner' && <section className="club-admin-section club-leader-access"><div className="club-admin-section-heading"><div><span className="eyebrow">OWNER CONTROLS</span><h2>Leader admin access</h2></div></div>{(activeClub.memberAccess || []).filter((member) => member.role === 'leader').length ? <>{(activeClub.memberAccess || []).filter((member) => member.role === 'leader').map((member) => <article className="club-leader-access-row" key={member.id}><div><strong>{member.email}</strong><small>{member.status === 'invited' ? 'Invitation pending' : 'Admin access active'}</small></div><div className="club-leader-permissions">{[['manage_posts','Post updates'],['manage_events','Manage events'],['edit_profile','Edit profile'],['view_finances','View finances']].map(([key,label]) => <label key={key}><input type="checkbox" checked={(clubMemberPermissionDraft[member.id] || []).includes(key)} onChange={(event) => setClubMemberPermissionDraft((draft) => ({ ...draft, [member.id]: event.target.checked ? [...new Set([...(draft[member.id] || []), key])] : (draft[member.id] || []).filter((permission) => permission !== key) }))}/>{label}</label>)}</div></article>)}<button className="primary-button" type="button" disabled={eventHubBusy} onClick={() => void saveClubMemberPermissions()}>{eventHubBusy ? 'Saving…' : 'Save leader permissions'}</button></> : <p className="hub-empty">Add leaders with their email addresses under Edit club details to invite them to the club admin page.</p>}</section>}
          <div className="club-admin-columns">
            <section className="club-admin-section club-admin-social"><div className="club-admin-section-heading"><div><span className="eyebrow">COMMUNITY</span><h2>Club updates</h2></div></div><form className="club-post-form" onSubmit={handleClubPostSubmit}><label htmlFor="club-post-body">Share an update with club members</label><textarea id="club-post-body" maxLength={3000} value={clubPostText} onChange={(event) => setClubPostText(event.target.value)} placeholder="Announcements, meeting reminders, milestones…"/><label className="club-post-image-picker">Add a photo (optional)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; setClubPostImageFile(file); setClubPostImagePreview(file ? URL.createObjectURL(file) : '') }}/></label>{clubPostImagePreview && <img className="club-update-image-preview" src={clubImageSource(clubPostImagePreview)} alt="Update image preview"/>}<button className="primary-button" type="submit" disabled={eventHubBusy}>{eventHubBusy ? 'Posting…' : 'Publish update'}</button></form><div className="club-post-feed">{activeClub.posts?.length ? activeClub.posts.map((post) => <article className="club-post-card" key={post.id}><header><span className="club-post-avatar">{activeClub.name.slice(0, 1)}</span><div><strong>{activeClub.name}</strong><small>{post.authorName} · {eventDate(post.createdAt)}</small></div></header>{post.body && <p>{post.body}</p>}{post.imageUrl && <img className="club-update-image" src={clubImageSource(post.imageUrl)} alt={`${activeClub.name} update`}/>}</article>) : <div className="hub-empty-card"><h3>No updates yet</h3><p>Your published club posts will appear here and on the club listing.</p></div>}</div></section>
            <section className="club-admin-section club-admin-events"><div className="club-admin-section-heading"><div><span className="eyebrow">EVENTS &amp; TICKETS</span><h2>Club events</h2></div></div><div className="club-create-event-link"><p>Create and manage club events while your monthly subscription is active.</p><button className="outline-button" type="button" onClick={() => { setEventForm((current) => ({ ...current, organizationId: activeClub.id })); setScreen('createEvent') }}>Create an event for this club</button></div><div className="club-managed-events">{activeClub.events?.length ? activeClub.events.map((item) => <article key={item.id}><div><strong>{item.title}</strong><small>{eventDate(item.startAt)} · {item.venue}</small></div><span className={`club-event-status ${item.status}`}>{item.status?.replaceAll('_', ' ')}</span><small>{item.ticketCount || 0} / {item.capacity || 0} tickets</small></article>) : <p className="hub-empty">Your club’s events will appear here.</p>}</div></section>
          </div>
          <section className="club-admin-section club-admin-details"><div className="club-admin-section-heading"><div><span className="eyebrow">CLUB PROFILE</span><h2>Club details</h2></div></div><div><span><small>Club name</small><strong>{activeClub.name}</strong></span><span><small>Type</small><strong>{activeClub.type?.replaceAll('_', ' ') || 'Club'}</strong></span><span><small>Contact email</small><strong>{activeClub.contactEmail || 'Not provided'}</strong></span><span><small>Contact phone</small><strong>{activeClub.contactPhone || 'Not provided'}</strong></span><span><small>Founded</small><strong>{activeClub.createdAt ? eventDate(activeClub.createdAt) : 'Recently'}</strong></span></div></section>
        </section>
      ) : screen === 'accountIssue' && activeUser ? (
        <section className="account-issue-page"><div className="auth-card"><div className="card-heading"><span className="eyebrow">ACCOUNT ACCESS</span><h2>We couldn’t load your account</h2></div><p>{error || 'Your account type could not be checked. Try again.'}</p><button type="button" className="primary-button" onClick={() => window.location.reload()}>Reload account access</button></div></section>
      ) : screen === 'digitalTwin' && activeUser && appAccountType === 'user' ? (
        <DigitalTwinPage events={hubEvents} eventsLoading={eventHubLoading} eventsError={eventHubError} organizations={hubOrganizations} hostels={publicHostels} hostelsLoading={publicHostelsLoading} hostelsError={publicHostelsError} onRetryEvents={loadEventHub} onRetryHostels={() => void loadPublicHostels()} onOpenEvents={() => setScreen('events')} onOpenClubs={() => setScreen('clubs')} onOpenHostels={() => setScreen('hostels')} onOpenSoko={() => setScreen('soko')} onOpenLibrary={() => { setStudentModule('units'); setScreen(profileSaved ? 'studentHome' : 'student') }}/>
      ) : screen === 'home' && activeUser && appAccountType === 'user' ? (
        <CommunityFeed user={firebaseUser} profile={profile} photo={photoPreview} events={hubEvents} organizations={hubOrganizations} onOpenEvents={() => setScreen('events')} onOpenClubs={() => setScreen('clubs')} onRefreshEvents={loadEventHub}/>
      ) : screen === 'soko' && activeUser && appAccountType === 'user' ? (
        <SokoPage/>
      ) : screen === 'sokoAgent' && activeUser && isSokoAgentAdmin ? (
        <SokoWhatsAppAgentAdmin/>
      ) : screen === 'eventsAgent' && activeUser && isSokoAgentAdmin ? (
        <EventsWhatsAppAgentAdmin/>
      ) : screen === 'hostels' && activeUser && appAccountType === 'user' ? (
        <section className="hub-page public-hostels-page"><div className="hub-heading"><div><span className="eyebrow">CHUKA COMMUNITY</span><h1>Chuka Hostels</h1><p>Find student accommodation shared by verified landlords around campus.</p></div></div><HostelBrowse hostels={publicHostels} loading={publicHostelsLoading} error={publicHostelsError} onRetry={() => void loadPublicHostels()}/></section>
      ) : (screen === 'events' || screen === 'eventDetails') && activeUser ? (
        <section className={`hub-page ${screen === 'eventDetails' ? 'public-event-page' : ''}`}>
          <div className="hub-heading">
            <div><span className="eyebrow">{eventIsAdminPreview ? 'ADMIN APPROVAL PREVIEW' : 'CHUKA COMRADES'}</span><h1>{screen === 'eventDetails' ? (selectedPublicEvent?.title || 'Event details') : 'Events on campus'}</h1><p>{eventIsAdminPreview ? 'This is how the event page will look to attendees after approval.' : screen === 'eventDetails' ? 'Event information, tickets, and attendee details.' : 'Find something happening, then keep your ticket in one place.'}</p></div>
            {screen === 'eventDetails' ? <button className="outline-button" type="button" onClick={closeEventPage}>← Back to events</button> : <button className="outline-button" type="button" onClick={openIndependentEventForm}>Create an event</button>}
          </div>
          {eventIsAdminPreview && <p className="event-preview-banner">Private admin preview · this event is not public yet.</p>}
          {eventHubError && <p className="form-message error-message hub-message">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message">{eventHubNotice}</p>}
          {clubInvitations.length > 0 && <section className="club-invitation-list"><div><span className="eyebrow">CLUB ADMIN ACCESS</span><h2>Invitations for you</h2></div>{clubInvitations.map((invitation) => <article key={invitation.id}><div><strong>{invitation.organizationName}</strong><small>{invitation.role} · invited to manage this club</small></div><button className="primary-button" type="button" disabled={eventHubBusy} onClick={() => void acceptClubInvitation(invitation)}>Accept invitation</button></article>)}</section>}
          {screen === 'events' && unpaidEventFees.length > 0 && <section className="event-payment-review"><strong>Events waiting for the KSh 1,000 publishing fee</strong>{unpaidEventFees.map((event) => <div key={event.id}><span>{event.title} · KSh 1,000</span><button className="primary-button" type="button" disabled={eventHubBusy} onClick={() => void startFreeEventFeePayment(event)}>{eventHubBusy ? 'Opening Paystack…' : 'Pay and publish'}</button></div>)}</section>}
          {eventHubLoading && eventsForCurrentPage.length === 0 ? <p className="hub-empty">Loading campus events…</p> : eventsForCurrentPage.length === 0 ? (
            <div className="hub-empty-card"><span className="hub-empty-icon">▦</span><h2>{screen === 'eventDetails' ? 'Event unavailable' : 'No events published yet'}</h2><p>{screen === 'eventDetails' ? 'This event may have been removed or is no longer available.' : 'Approved events from students, organizers, clubs, and societies will appear here.'}</p>{screen === 'events' && <button className="primary-button" type="button" onClick={openIndependentEventForm}>Create an event</button>}</div>
          ) : (
            <div className={`event-grid ${screen === 'eventDetails' ? 'event-detail-grid' : ''}`}>{eventsForCurrentPage.map((event) => {
              const isPreview = screen === 'eventDetails' && canReviewEventHub && event.id === selectedEventId && event.status === 'pending_review'
              const myEventTicket = hubTickets.find((ticket) => ticket.eventId === event.id && ['valid', 'checked_in', 'pending_payment', 'payment_rejected'].includes(ticket.status))
              const hasTicket = myEventTicket && ['valid', 'checked_in'].includes(myEventTicket.status)
              const parsedTicketTypes = parseJsonArray(event.ticketTypes)
              const ticketTypes = parsedTicketTypes.length ? parsedTicketTypes : [{ id: `legacy-${event.id}`, name: event.ticketType || 'Regular', priceKes: Number(event.ticketPriceKes || 0), capacity: Number(event.capacity || 0), inclusions: event.ticketInclusions || '', paymentMethod: event.paymentMethod || '', paymentDetails: event.paymentDetails || '', paymentInstructions: '' }]
              const starts = new Date(event.startAt)
              const month = Number.isNaN(starts.getTime()) ? 'TBA' : new Intl.DateTimeFormat('en-KE', { month: 'short', timeZone: 'Africa/Nairobi' }).format(starts)
              const day = Number.isNaN(starts.getTime()) ? '—' : new Intl.DateTimeFormat('en-KE', { day: '2-digit', timeZone: 'Africa/Nairobi' }).format(starts)
              return <article className={`hub-event-card${screen === 'eventDetails' ? ' event-detail-card' : ''}`} id={`event-${event.id}`} key={event.id}>
                <img className="event-card-poster" src={event.imageUrl ? clubImageSource(event.imageUrl) : '/events-logo.jpg'} alt={`${event.title} event logo`} loading="lazy" onError={(imageEvent) => { imageEvent.currentTarget.onerror = null; imageEvent.currentTarget.src = '/events-logo.jpg' }}/>
                <div className="event-card-date-row"><span className="event-calendar"><b>{month}</b><strong>{day}</strong></span><div><EventCountdown startAt={event.startAt}/><span className="event-category">{event.category || 'Campus event'}</span></div><span className="event-price">{ticketTypes.length > 1 ? `${ticketTypes.length} ticket types` : Number(ticketTypes[0].priceKes) > 0 ? `KSh ${Number(ticketTypes[0].priceKes).toLocaleString()}` : 'Free'}</span></div>
                <h2>{event.title}</h2><p className="hub-event-description">{event.description || 'Join your campus community for this event.'}</p>
                {screen === 'events' && <button className="event-view-button" type="button" onClick={() => openEventPage(event)}>View event &amp; all ticket types <span aria-hidden="true">→</span></button>}
                {isPreview && <div className="event-preview-actions"><strong>Review this public view</strong><p>All ticket types and event details above will be visible after publication.</p><div><button type="button" className="outline-button" disabled={eventHubBusy} onClick={async () => { const result = await reviewHubItem('review_event', { eventId: event.id, decision: 'reject' }, 'Event rejected.'); if (result?.event) closeEventPage() }}>Reject</button><button type="button" className="primary-button" disabled={eventHubBusy} onClick={() => void reviewHubItem('review_event', { eventId: event.id, decision: 'publish' }, 'Event published.')}>{eventHubBusy ? 'Saving…' : 'Approve and publish'}</button></div></div>}
                {isPreview && <p className="event-preview-ticket-note">Ticket actions are disabled in this approval preview.</p>}
                <div className="event-ticket-options">{ticketTypes.map((tier) => {
                  const price = Number(tier.priceKes || 0)
                  const tierPending = (event.viewerPendingTicketTierIds || []).includes(tier.id)
                  return <div className="event-ticket-option" key={tier.id}><div className="event-ticket-summary"><div><strong>{tier.name} · {price > 0 ? `KSh ${price.toLocaleString()}` : 'Free'}</strong><small>{tier.capacity} available</small></div>{tier.inclusions && <span>Includes: {tier.inclusions}</span>}</div>
                    {price > 0 && <div className="event-payment-details"><strong>Secure checkout · M-PESA or card</strong><small>Paystack confirms payment automatically. Chuka Comrades keeps a 10% platform commission; the organizer receives the remainder.</small></div>}
                    {price > 0 && !isPreview && !hasTicket && !tierPending && <button className="primary-button" type="button" disabled={eventHubBusy || Boolean(myEventTicket)} onClick={() => void handlePaidTicketCheckout(event, tier)}>{eventHubBusy ? 'Opening checkout…' : `Get ${tier.name} ticket · Pay KSh ${price.toLocaleString()}`}</button>}
                    {price === 0 && !isPreview && <button className="primary-button" type="button" disabled={eventHubBusy || Boolean(myEventTicket)} onClick={() => void handleTicketRegistration(event.id, tier.id)}>{hasTicket ? 'Ticket in My Tickets' : myEventTicket?.status === 'payment_rejected' ? 'Previous payment request declined' : eventHubBusy ? 'Please wait…' : `Get ${tier.name} ticket`}</button>}
                  </div>
                })}</div>
                <div className="event-meta"><span>◷ {eventDate(event.startAt)}</span><span>⌖ {event.venue || 'Venue to be announced'}</span><span>By {event.organizationName || 'Chuka Comrades'}</span>{event.contactEmail && <a href={`mailto:${event.contactEmail}`}>✉ {event.contactEmail}</a>}{event.contactPhone && <a href={`tel:${event.contactPhone}`}>☎ {event.contactPhone}</a>}</div>
                {hasTicket && <p className="event-payment-pending">Ticket confirmed · available in My Tickets</p>}
                {String(event.referralsEnabled) === 'true' && <section className="event-payment-review"><strong>Share this event and earn a referral reward</strong>{event.viewerReferral && <p>{Number(event.viewerReferral.tickets || 0)} tickets · KSh {Number(event.viewerReferral.rewardAccruedKes || 0).toLocaleString()} earned · KSh {Math.max(0, Number(event.viewerReferral.rewardAccruedKes || 0) - Number(event.viewerReferral.rewardPaidKes || 0)).toLocaleString()} outstanding</p>}<button className="outline-button" type="button" disabled={eventHubBusy} onClick={() => void createEventReferralLink(event)}>{eventReferralLinks[event.id] ? 'Copy my referral link again' : event.viewerReferral ? 'Copy my referral link' : 'Create my referral link'}</button>{event.createdBy === firebaseUser?.uid && event.referrals?.length > 0 && <div className="event-referral-ledger"><strong>Referral rewards for this event</strong>{event.referrals.map((referral) => { const key = `${event.id}:${referral.id}`; const outstanding = Math.max(0, Number(referral.rewardAccruedKes || 0) - Number(referral.rewardPaidKes || 0)); return <div className="event-referral-row" key={referral.id}><span>{referral.referrerName} · {referral.tickets || 0} tickets · KSh {Number(referral.rewardAccruedKes || 0).toLocaleString()} accrued · KSh {outstanding.toLocaleString()} due</span>{outstanding > 0 && <><input aria-label={`Referral payment amount for ${referral.referrerName}`} type="number" min="1" max={outstanding} placeholder="KSh paid" value={referralPayoutInputs[key]?.amountKes || ''} onChange={(inputEvent) => setReferralPayoutInputs((current) => ({ ...current, [key]: { ...(current[key] || {}), amountKes: inputEvent.target.value } }))}/><input aria-label={`Referral payment reference for ${referral.referrerName}`} placeholder="M-PESA / bank reference" value={referralPayoutInputs[key]?.paymentReference || ''} onChange={(inputEvent) => setReferralPayoutInputs((current) => ({ ...current, [key]: { ...(current[key] || {}), paymentReference: inputEvent.target.value } }))}/><button type="button" className="outline-button" disabled={eventHubBusy} onClick={() => void settleEventReferralReward(event, referral)}>Record reward paid</button></>}</div>})}<small>Pay the reward to the referrer from the organizer’s share, then record the payment reference here.</small></div>}</section>}
                <div className="event-attendees"><strong>{event.joinedCount || 0} joined attendee{event.joinedCount === 1 ? '' : 's'}</strong>{event.joinedMembers?.length ? <div>{event.joinedMembers.slice(0, 8).map((member, index) => <span key={`${member.name}-${index}`} title={`${member.name} · ${member.ticketType}`}>{member.name?.trim().slice(0, 1).toUpperCase() || 'C'}</span>)}</div> : <small>Be the first to get a ticket</small>}{event.joinedMembers?.length > 0 && <small>{event.joinedMembers.slice(0, 5).map((member) => member.name).join(', ')}{event.joinedMembers.length > 5 ? ` +${event.joinedMembers.length - 5} more` : ''}</small>}</div>
                {event.createdBy === firebaseUser?.uid && <div className="event-owner-actions"><button className="event-share-button" type="button" onClick={() => beginEventEdit(event)}>Edit event post</button><button className="event-share-button event-delete-button" type="button" disabled={eventHubBusy} onClick={() => void handleDeleteEvent(event)}>Delete event</button></div>}
                {event.status !== 'pending_review' && <div className="event-share-actions"><button className="event-share-button" type="button" onClick={() => void handleShareEvent(event)}>↗ Share event</button><button className="event-share-button event-whatsapp-button" type="button" onClick={() => void handleWhatsAppShareEvent(event)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.496.099-.198.05-.372-.025-.521-.075-.149-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51-.173-.008-.372-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.002-5.45 4.437-9.884 9.894-9.884 2.64.001 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.438 9.884-9.891 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.88 11.88 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.48-8.412z"/></svg> WhatsApp</button></div>}
              </article>
            })}</div>
          )}
        </section>
      ) : screen === 'createEvent' && activeUser ? (
        <section className="hub-page organizer-page">
          <div className="hub-heading"><div><span className="eyebrow">EVENTS &amp; TICKETS</span><h1>{editingEventId ? 'Edit event' : 'Create an event'}</h1><p>{editingEventId ? 'Update your event information. Ticket capacity cannot be reduced below tickets already issued or awaiting checkout.' : 'Add the event details and ticket information. Free independent events publish after the KSh 1,000 fee is confirmed. Paid events publish automatically after you connect a settlement account.'}</p></div>{editingEventId && <button className="outline-button" type="button" onClick={cancelEventEdit}>Cancel editing</button>}</div>
          {eventHubError && <p className="form-message error-message hub-message" role="alert">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message" role="status">{eventHubNotice}</p>}
          {pendingEventFee && <section className="event-payment-details"><strong>{pendingEventFee.title} is saved and waiting for its publishing fee.</strong><small>Pay KSh 1,000 to publish the free event automatically.</small><button className="primary-button" type="button" disabled={eventHubBusy} onClick={() => void startFreeEventFeePayment(pendingEventFee)}>{eventHubBusy ? 'Opening Paystack…' : 'Pay KSh 1,000 and publish'}</button></section>}
          <form className="hub-form event-create-form" onSubmit={handleCreateEvent}>
            {myOrganizations.length > 0 ? <><label>Who is organizing this event?<select value={eventForm.organizationId || ''} onChange={(event) => setEventForm((current) => ({ ...current, organizationId: event.target.value }))}><option value="">Independent event · {profile.fullName || activeUser.displayName || 'You'}</option>{myOrganizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select></label><p className="role-review-note">Choose Independent event to submit under your own name. You don’t need a club or society.</p></> : <p className="role-review-note"><strong>Independent event:</strong> This will be submitted under your name. You don’t need a club or society.</p>}
            <div className="event-poster-card"><div className="event-poster-mark">{eventPosterPreview ? <img src={clubImageSource(eventPosterPreview)} alt="Event poster preview"/> : <span>▦</span>}</div><div><strong>Event poster or logo</strong><small>{editingEventId ? 'Current poster stays unless you choose a replacement.' : 'Upload a square logo or event poster. JPG, PNG, or WEBP.'}</small><label className="outline-button">{eventPosterPreview ? 'Replace image' : 'Choose image'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; setEventPosterFile(file); setEventPosterPreview(file ? URL.createObjectURL(file) : '') }}/></label></div></div>
            <label>Event name<input required maxLength={140} value={eventForm.title} onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Chuka Cultural Night"/></label>
            <label>Event description<textarea maxLength={3000} value={eventForm.description} onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))} placeholder="What should attendees know?"/></label>
            <div className="field-row"><label>Category<input value={eventForm.category} onChange={(event) => setEventForm((current) => ({ ...current, category: event.target.value }))} placeholder="Campus"/></label><label>Capacity<input type="number" required min="1" max="50000" value={eventForm.capacity} onChange={(event) => setEventForm((current) => ({ ...current, capacity: event.target.value }))}/></label></div>
            <div className="field-row"><label>Starts<input type="datetime-local" required value={eventForm.startAt} onChange={(event) => setEventForm((current) => ({ ...current, startAt: event.target.value }))}/></label><label>Ends (optional)<input type="datetime-local" value={eventForm.endAt} onChange={(event) => setEventForm((current) => ({ ...current, endAt: event.target.value }))}/></label></div>
            <label>Venue<input required maxLength={180} value={eventForm.venue} onChange={(event) => setEventForm((current) => ({ ...current, venue: event.target.value }))} placeholder="Campus venue or location"/></label>
            <div className="field-row"><label>Organizer email<input required type="email" maxLength={180} value={eventForm.contactEmail || activeUser.email || ''} onChange={(event) => setEventForm((current) => ({ ...current, contactEmail: event.target.value }))} placeholder="name@example.com"/></label><label>Organizer WhatsApp number<input required type="tel" maxLength={40} value={eventForm.contactPhone} onChange={(event) => setEventForm((current) => ({ ...current, contactPhone: event.target.value }))} placeholder={profile.phone || 'e.g. 0712 345 678'}/></label></div>
            <section className="event-ticket-editor"><div className="ticket-editor-heading"><div><h2>Event referrals</h2><small>Optional: let attendees share trackable links and earn a reward from your share of paid tickets.</small></div></div><label className="event-referral-toggle"><input type="checkbox" checked={Boolean(eventForm.referralsEnabled)} onChange={(event) => setEventForm((current) => ({ ...current, referralsEnabled: event.target.checked }))}/> Enable referrals for this event</label>{eventForm.referralsEnabled && <div className="field-row"><label>Reward type<select value={eventForm.referralRewardMode} onChange={(event) => setEventForm((current) => ({ ...current, referralRewardMode: event.target.value }))}><option value="fixed">Fixed amount per paid ticket (KSh)</option><option value="percent">Percentage of ticket price</option></select></label><label>{eventForm.referralRewardMode === 'percent' ? 'Reward percentage (max 90%)' : 'Reward per paid ticket (KSh)'}<input required type="number" min="1" max={eventForm.referralRewardMode === 'percent' ? '90' : '10000000'} step={eventForm.referralRewardMode === 'percent' ? '1' : '1'} value={eventForm.referralRewardValue} onChange={(event) => setEventForm((current) => ({ ...current, referralRewardValue: event.target.value }))}/></label></div>}<p className="role-review-note">The platform’s 10% commission is reserved first. Referral rewards come from the organizer’s 90% share.</p></section>
            {eventForm.ticketTypes.some((tier) => Number(tier.priceKes) > 0 || tier.pricingMode === 'paid') && !(eventForm.organizationId ? myOrganizations.some((organization) => organization.id === eventForm.organizationId && organization.paystackSubaccountCode) : personalPayoutConfigured) && <section className="event-ticket-editor"><div className="ticket-editor-heading"><div><h2>Organizer payout account</h2><small>Paystack settles paid-ticket earnings to this verified bank account. The organizer receives 90%, less any referral reward chosen above.</small></div></div><div className="field-row"><label>Settlement bank<select required value={eventForm.settlementBankCode} onChange={(event) => setEventForm((current) => ({ ...current, settlementBankCode: event.target.value }))}><option value="">Choose a bank</option>{eventBanks.map((bank) => <option key={`${bank.code}-${bank.name}`} value={bank.code}>{bank.name}</option>)}</select></label><label>Bank account number<input required inputMode="numeric" autoComplete="off" value={eventForm.settlementAccountNumber} onChange={(event) => setEventForm((current) => ({ ...current, settlementAccountNumber: event.target.value }))}/></label></div><p className="role-review-note">Check the account details carefully. Paystack sends the organizer’s ticket share to this bank account.</p></section>}
            <section className="event-ticket-editor"><div className="ticket-editor-heading"><div><h2>Ticket types</h2><small>Create up to 12 ticket options with your own names and prices.</small></div><button className="outline-button" type="button" disabled={eventForm.ticketTypes.length >= 12} onClick={() => setEventForm((current) => ({ ...current, ticketTypes: [...current.ticketTypes, { id: '', name: '', priceKes: '0', pricingMode: 'free', capacity: current.capacity || '100', inclusions: '', paymentMethod: 'mpesa_phone', paymentDetails: '', paymentInstructions: '' }] }))}>+ Add ticket type</button></div>
              {eventForm.ticketTypes.map((tier, index) => <div className="event-ticket-tier-editor" key={tier.id || `new-tier-${index}`}><div className="ticket-tier-title"><strong>Ticket option {index + 1}</strong>{eventForm.ticketTypes.length > 1 && <button className="text-button" type="button" onClick={() => setEventForm((current) => ({ ...current, ticketTypes: current.ticketTypes.filter((_, tierIndex) => tierIndex !== index) }))}>Remove</button>}</div><div className="field-row"><label>Ticket name<input required maxLength={60} value={tier.name} onChange={(e) => setEventForm((current) => ({ ...current, ticketTypes: current.ticketTypes.map((item, i) => i === index ? { ...item, name: e.target.value } : item) }))} placeholder="Regular, VIP, Early Bird…"/></label><label>Price<select value={tier.pricingMode || (Number(tier.priceKes) > 0 ? 'paid' : 'free')} onChange={(e) => setEventForm((current) => ({ ...current, ticketTypes: current.ticketTypes.map((item, i) => i === index ? { ...item, pricingMode: e.target.value, priceKes: e.target.value === 'paid' ? (item.priceKes && Number(item.priceKes) > 0 ? item.priceKes : '') : '0' } : item) }))}><option value="free">Free</option><option value="paid">Paid</option></select></label></div><div className="field-row"><label>Quantity available<input required type="number" min="1" max="50000" value={tier.capacity} onChange={(e) => setEventForm((current) => ({ ...current, ticketTypes: current.ticketTypes.map((item, i) => i === index ? { ...item, capacity: e.target.value } : item) }))}/></label>{(tier.pricingMode === 'paid' || Number(tier.priceKes) > 0) && <label>Price (KES)<input required type="number" min="1" max="10000000" value={tier.priceKes} onChange={(e) => setEventForm((current) => ({ ...current, ticketTypes: current.ticketTypes.map((item, i) => i === index ? { ...item, priceKes: e.target.value } : item) }))} placeholder="e.g. 500"/></label>}</div>{(tier.pricingMode === 'paid' || Number(tier.priceKes) > 0) && <p className="role-review-note">Paid tickets use secure Paystack checkout. Settlement and ticket confirmation happen automatically.</p>}<label>What comes with this ticket? (optional)<textarea maxLength={500} value={tier.inclusions} onChange={(e) => setEventForm((current) => ({ ...current, ticketTypes: current.ticketTypes.map((item, i) => i === index ? { ...item, inclusions: e.target.value } : item) }))} placeholder="Entry, a drink, meal…"/></label></div>)}
              <p className="role-review-note">Paystack verifies paid tickets automatically and issues the ticket after payment. Free tickets are issued immediately.</p>
            </section>
            <button className="primary-button" type="submit" disabled={eventHubBusy}>{eventHubBusy ? (editingEventId ? 'Saving…' : 'Submitting…') : editingEventId ? 'Save event changes' : 'Create event'}</button>
          </form>
          {canReviewEventHub && <section className="admin-review-panel"><h2>Events waiting for review</h2>{adminQueue.events.length === 0 ? <p>No event submissions waiting.</p> : adminQueue.events.map((event) => <article className="review-row event-review-row" key={event.id}><div className="event-review-heading"><img src={event.imageUrl ? clubImageSource(event.imageUrl) : '/events-logo.jpg'} alt="" onError={(imageEvent) => { imageEvent.currentTarget.onerror = null; imageEvent.currentTarget.src = '/events-logo.jpg' }}/><div><strong>{event.title}</strong><span>{event.organizerName || 'Independent organizer'} · {event.venue} · {eventDate(event.startAt)}</span></div></div><button type="button" className="outline-button" onClick={() => openEventPage(event)}>Preview public view</button><button type="button" className="outline-button" onClick={() => void reviewHubItem('review_event', { eventId: event.id, decision: 'reject' }, 'Event rejected.')}>Reject</button><button type="button" className="primary-button" onClick={() => void reviewHubItem('review_event', { eventId: event.id, decision: 'publish' }, 'Event published.')}>Publish</button></article>)}</section>}
        </section>
      ) : screen === 'clubs' && activeUser ? (
        <section className="hub-page">
          <div className="hub-heading"><div><span className="eyebrow">CHUKA COMMUNITY</span><h1>Clubs &amp; Societies</h1><p>Discover student groups, see the clubs you belong to, and invite friends to join.</p></div><button className="outline-button" type="button" onClick={() => setScreen('organizer')}>Register a club or society</button></div>
          {eventHubError && <p className="form-message error-message hub-message">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message">{eventHubNotice}</p>}
          <div className="organization-browser-controls"><div className="organization-view-tabs" role="tablist" aria-label="Club list"><button type="button" role="tab" aria-selected={organizationView === 'all'} className={organizationView === 'all' ? 'active' : ''} onClick={() => setOrganizationView('all')}>All clubs <span>{hubOrganizations.length}</span></button><button type="button" role="tab" aria-selected={organizationView === 'mine'} className={organizationView === 'mine' ? 'active' : ''} onClick={() => setOrganizationView('mine')}>My clubs <span>{joinedOrganizations.length}</span></button></div><label className="organization-search"><span aria-hidden="true">⌕</span><input type="search" value={organizationSearch} onChange={(event) => setOrganizationSearch(event.target.value)} placeholder="Search clubs and societies" aria-label="Search clubs and societies"/></label></div>
          {hubOrganizations.length === 0 ? <div className="hub-empty-card"><span className="hub-empty-icon">◎</span><h2>Organizations are getting started</h2><p>Approved clubs and societies will appear here. Start a request if you represent a student group.</p><button className="primary-button" type="button" onClick={() => setScreen('organizer')}>Become an organizer</button></div> : visibleOrganizations.length === 0 ? <div className="hub-empty-card"><span className="hub-empty-icon">⌕</span><h2>{organizationView === 'mine' && !organizationSearch.trim() ? 'You haven’t joined any clubs yet' : 'No clubs found'}</h2><p>{organizationView === 'mine' && !organizationSearch.trim() ? 'Browse all clubs and societies, then join the groups you are interested in.' : 'Try another search or browse all clubs and societies.'}</p>{organizationView === 'mine' && !organizationSearch.trim() ? <button className="primary-button" type="button" onClick={() => setOrganizationView('all')}>Browse all clubs</button> : <button className="outline-button" type="button" onClick={() => { setOrganizationSearch(''); setOrganizationView('all') }}>Clear search</button>}</div> : (
            <div className="organization-grid">{visibleOrganizations.map((organization) => <article className="organization-card" key={organization.id}>
              {organization.logoUrl ? <img className="organization-logo" src={clubImageSource(organization.logoUrl)} alt={`${organization.name} logo`} loading="lazy"/> : <span className="organization-mark">{organization.name?.trim().slice(0, 1).toUpperCase() || 'C'}</span>}<span className="event-category">{organization.type?.replaceAll('_', ' ') || 'Student organization'}</span>
              <h2>{organization.name}</h2><p>{organization.description || 'A Chuka University student organization.'}</p>
              {organization.leaders?.length > 0 && <div className="organization-leadership"><strong>Club leadership</strong><div className="organization-leader-list">{organization.leaders.map((leader) => <span className="organization-leader" key={`${leader.name}-${leader.position}`}>{leader.photoUrl && <img src={clubImageSource(leader.photoUrl)} alt={`${leader.name}, ${leader.position}`} loading="lazy"/>}<span><b>{leader.name}</b><small>{leader.position}</small></span></span>)}</div></div>}
              {organization.posts?.[0] && <div className="organization-latest-post"><strong>Latest club update</strong>{organization.posts[0].body && <p>{organization.posts[0].body}</p>}{organization.posts[0].imageUrl && <img className="club-update-image" src={clubImageSource(organization.posts[0].imageUrl)} alt={`${organization.name} update`}/>}<small>{organization.posts[0].authorName} · {eventDate(organization.posts[0].createdAt)}</small></div>}
              <small>{organization.followerCount || 0} joined member{organization.followerCount === 1 ? '' : 's'} · your name is shown when you join</small>
              <button className="outline-button" type="button" onClick={() => openOrganizationPage(organization)}>View club page</button>
              {myOrganizations.some((managed) => managed.id === organization.id) && <button className="outline-button" type="button" onClick={() => { setSelectedClubId(organization.id); setScreen('clubAdmin') }}>Manage club</button>}
              <button className={organization.viewerFollowing ? 'outline-button' : 'primary-button'} type="button" disabled={eventHubBusy} onClick={() => void toggleOrganizationFollow(organization)}>{organization.viewerFollowing ? 'Joined · Leave club' : 'Join club'}</button>
              <button className="organization-invite-button" type="button" onClick={() => void inviteToOrganization(organization)}><WhatsAppLogo size={19} className="organization-invite-logo"/> Invite to join</button>
            </article>)}</div>
          )}
        </section>
      ) : screen === 'clubDetails' && activeUser && publicClub ? (
        <section className="hub-page public-club-page">
          <button className="outline-button club-back-button" type="button" onClick={closeOrganizationPage}>← Back to Clubs &amp; Societies</button>
          <header className="public-club-cover"><div className="public-club-logo">{publicClub.logoUrl ? <img src={clubImageSource(publicClub.logoUrl)} alt={`${publicClub.name} logo`}/> : <span>{publicClub.name.slice(0, 1)}</span>}</div><div><span className="event-category">{publicClub.type?.replaceAll('_', ' ') || 'Student organization'}</span><h1>{publicClub.name}</h1><p>{publicClub.description || 'A Chuka University student organization.'}</p><small>{publicClub.campus || 'Chuka University'}{publicClub.createdAt ? ` · Established ${eventDate(publicClub.createdAt)}` : ''}</small></div><div className="public-club-join"><strong>{publicClub.followerCount || 0}</strong><span>joined members</span>{!publicClub.viewerFollowing && <small>Your name will appear in the member list.</small>}<button className={publicClub.viewerFollowing ? 'outline-button' : 'primary-button'} type="button" disabled={eventHubBusy} onClick={() => void toggleOrganizationFollow(publicClub)}>{publicClub.viewerFollowing ? 'Joined · Leave club' : 'Join club'}</button><button className="organization-invite-button" type="button" onClick={() => void inviteToOrganization(publicClub)}><WhatsAppLogo size={19} className="organization-invite-logo"/> Invite to join</button></div></header>
          <div className="public-club-columns"><div className="public-club-main">
            <section className="club-admin-section"><div className="club-admin-section-heading"><div><span className="eyebrow">CLUB UPDATES</span><h2>Latest from {publicClub.name}</h2></div></div>{publicClub.posts?.length ? <div className="club-post-feed">{publicClub.posts.map((post) => <article className="club-post-card" key={post.id}><header><span className="club-post-avatar">{publicClub.name.slice(0, 1)}</span><div><strong>{publicClub.name}</strong><small>{post.authorName} · {eventDate(post.createdAt)}</small></div></header>{post.body && <p>{post.body}</p>}{post.imageUrl && <img className="club-update-image" src={clubImageSource(post.imageUrl)} alt={`${publicClub.name} update`}/>}</article>)}</div> : <div className="hub-empty-card"><h3>No updates yet</h3><p>Club announcements and photos will show here.</p></div>}</section>
            <section className="club-admin-section"><div className="club-admin-section-heading"><div><span className="eyebrow">EVENTS</span><h2>Upcoming club events</h2></div></div>{publicClub.events?.length ? <div className="club-managed-events">{publicClub.events.map((item) => <article key={item.id}><div><strong>{item.title}</strong><small>{eventDate(item.startAt)} · {item.venue || 'Venue to be announced'}</small></div><span className="club-event-status published">{item.status?.replaceAll('_', ' ')}</span><button className="outline-button" type="button" onClick={() => setScreen('events')}>View event</button></article>)}</div> : <p className="hub-empty">This club has not published any events yet.</p>}</section>
          </div><aside className="public-club-sidebar">
            <section className="club-admin-section"><div className="club-admin-section-heading"><div><span className="eyebrow">MEMBERS</span><h2>Joined members</h2></div></div><p className="member-visibility-note">Members appear with their profile photos when available.</p>{publicClub.members?.length ? <div className="public-club-members">{publicClub.members.map((member, index) => <span key={`${member.name}-${member.joinedAt}-${index}`}>{member.photoUrl ? <img src={clubImageSource(member.photoUrl)} alt=""/> : <i>{member.name.trim().slice(0, 1).toUpperCase()}</i>}<b>{member.name}</b></span>)}</div> : <p className="hub-empty">{publicClub.followerCount ? 'Earlier followers are counted above. Member photos and names appear here as students join.' : 'No one has joined yet. Be the first to join.'}</p>}</section>
            <section className="club-admin-section club-admin-details public-club-details"><div className="club-admin-section-heading"><div><span className="eyebrow">PROFILE</span><h2>Club details</h2></div></div><div><span><small>Organization type</small><strong>{publicClub.type?.replaceAll('_', ' ') || 'Club'}</strong></span><span><small>Contact email</small><strong>{publicClub.contactEmail || 'Not provided'}</strong></span><span><small>Contact phone</small><strong>{publicClub.contactPhone || 'Not provided'}</strong></span><span><small>Campus</small><strong>{publicClub.campus || 'Chuka University'}</strong></span></div><h3>Leadership team</h3>{publicClub.leaders?.length ? <div className="public-club-leaders">{publicClub.leaders.map((leader, index) => <article className="public-club-leader" key={`${leader.id || leader.name}-${leader.position}-${index}`}>{leader.photoUrl ? <img src={clubImageSource(leader.photoUrl)} alt={`${leader.name}, ${leader.position}`}/> : <span className="public-club-leader-fallback">{leader.name?.trim().slice(0, 1).toUpperCase() || 'C'}</span>}<div><strong>{leader.name}</strong><small>{leader.position}</small></div></article>)}</div> : <p className="hub-empty">Leadership details will be added soon.</p>}<h3>Social media &amp; groups</h3>{publicClub.socialLinks?.length ? <div className="public-club-social-links">{publicClub.socialLinks.map((link, index) => <a key={`${link.platform}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer"><span>{link.platform}</span><strong>{["WhatsApp", "Telegram"].includes(link.platform) ? "Join" : link.platform === "Website" ? "Visit" : "Follow"} {link.platform === "Website" ? "website" : link.platform}</strong><i aria-hidden="true">↗</i></a>)}</div> : <p className="hub-empty">The club has not added any social links yet.</p>}</section>
          </aside></div>
        </section>
      ) : screen === 'tickets' && activeUser ? (
        <section className="hub-page">
          <div className="hub-heading"><div><span className="eyebrow">YOUR EVENT WALLET</span><h1>My Tickets</h1><p>Free event tickets linked to your Chuka Comrades account.</p></div></div>
          {eventHubError && <p className="form-message error-message hub-message">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message">{eventHubNotice}</p>}
          {hubTickets.length === 0 ? <div className="hub-empty-card"><span className="hub-empty-icon">▱</span><h2>Your ticket wallet is empty</h2><p>Browse campus events and register for a free ticket to see it here.</p><button className="primary-button" type="button" onClick={() => setScreen('events')}>Browse events</button></div> : (
            <div className="ticket-list">{hubTickets.map((ticket) => {
              const ticketEvent = hubEvents.find((event) => event.id === ticket.eventId)
              const posterUrl = ticketEvent?.imageUrl ? clubImageSource(ticketEvent.imageUrl) : '/events-logo.jpg'
              return <article className={`ticket-card${printingTicketId === ticket.id ? ' is-printing' : ''}`} key={ticket.id}>
                <img className="ticket-event-background" src={posterUrl} alt="" onError={(imageEvent) => { imageEvent.currentTarget.onerror = null; imageEvent.currentTarget.src = '/events-logo.jpg' }}/>
                <div className="ticket-card-content">
                  <div className="ticket-qr-wrap"><TicketQr value={ticket.qrToken}/><span>{ticket.status?.replaceAll('_', ' ') || 'valid'}</span></div>
                  <div className="ticket-info"><span className="eyebrow">CHUKA COMRADES · ADMISSION</span><h2>{ticket.eventTitle}</h2><div className="ticket-attendee"><small>THIS TICKET IS FOR</small><strong>{ticket.fullName || firebaseUser?.displayName || 'Chuka Comrade'}</strong></div><p>{eventDate(ticket.startAt)} · {ticket.venue || 'Venue to be announced'}</p><p className="ticket-type">{ticket.ticketType || 'General Admission'} · {Number(ticket.priceKes || 0) > 0 ? `KSh ${Number(ticket.priceKes).toLocaleString()}` : 'Free'}</p><small>Ticket code <strong>{ticket.ticketCode}</strong></small>
                    <div className="ticket-actions"><button type="button" className="ticket-action-button" disabled={downloadingTicketId === ticket.id} onClick={() => void handleTicketDownload(ticket, posterUrl)}>{downloadingTicketId === ticket.id ? 'Preparing…' : '↓ Download ticket'}</button><button type="button" className="ticket-action-button" onClick={() => setPrintingTicketId(ticket.id)}>⎙ Print ticket</button></div>
                  </div>
                </div>
              </article>
            })}</div>
          )}
        </section>
      ) : screen === 'organizer' && activeUser ? (
        <section className="hub-page organizer-page">
          <div className="hub-heading"><div><span className="eyebrow">BUILD CAMPUS LIFE</span><h1>Register a club or society</h1><p>Register a student group and define its leadership. Approved clubs can manage their public page and submit events.</p></div></div>
          {eventHubError && <p className="form-message error-message hub-message">{eventHubError}</p>}
          {eventHubNotice && <p className="form-message success-message hub-message">{eventHubNotice}</p>}
          <section className="event-checkin-panel">
            <div className="event-checkin-heading"><div><span className="eyebrow">EVENT ORGANIZER</span><h2>Scan tickets at the entrance</h2><p>Scan an attendee’s QR ticket to confirm it and prevent the same ticket being used twice.</p></div><span className="event-checkin-mark" aria-hidden="true">▦</span></div>
            {organizerCheckInEvents.length ? <>
              <label className="event-checkin-event-select">Choose your event<select value={organizerCheckInEventId} onChange={(changeEvent) => { setOrganizerCheckInEventId(changeEvent.target.value); setTicketScanResult(null) }}><option value="">Select an event</option>{organizerCheckInEvents.map((event) => <option value={event.id} key={event.id}>{event.title}</option>)}</select></label>
              {organizerCheckInEventId && <>
                <div className="event-checkin-controls"><button className="primary-button" type="button" disabled={ticketCheckInBusy} onClick={() => setOrganizerScannerOpen((open) => !open)}>{organizerScannerOpen ? 'Stop camera scanner' : 'Start camera scanner'}</button><small>Allow camera access when your browser asks.</small></div>
                <TicketQrScanner enabled={organizerScannerOpen} onScan={(value) => void confirmOrganizerTicket(value)}/>
                <form className="event-checkin-manual" onSubmit={(submitEvent) => { submitEvent.preventDefault(); void confirmOrganizerTicket(ticketCheckInInput.trim()) }}><label>Or enter the printed ticket code<input value={ticketCheckInInput} onChange={(changeEvent) => setTicketCheckInInput(changeEvent.target.value)} placeholder="CC-0123ABCDEF" autoComplete="off"/></label><button className="outline-button" type="submit" disabled={ticketCheckInBusy || !ticketCheckInInput.trim()}>{ticketCheckInBusy ? 'Checking…' : 'Confirm ticket'}</button></form>
                {ticketScanResult && <div className={`ticket-checkin-result${ticketScanResult.error || ticketScanResult.alreadyCheckedIn ? ' is-warning' : ' is-confirmed'}`} role="status">{ticketScanResult.error ? <><strong>Ticket not confirmed</strong><span>{ticketScanResult.error}</span></> : ticketScanResult.alreadyCheckedIn ? <><strong>Already checked in</strong><span>{ticketScanResult.ticket?.fullName} · {ticketScanResult.ticket?.ticketType} · {ticketScanResult.ticket?.ticketCode}</span></> : <><strong>✓ Ticket confirmed</strong><span>{ticketScanResult.ticket?.fullName} · {ticketScanResult.ticket?.ticketType} · {ticketScanResult.ticket?.ticketCode}</span></>}</div>}
              </>}
            </> : <p className="event-checkin-empty">Your published events will appear here when they’re ready for attendee check-in.</p>}
          </section>
          {organizerRequest && <div className={`application-status status-${organizerRequest.status}`}><strong>Organizer request: {organizerRequest.status?.replaceAll('_', ' ')}</strong><span>{organizerRequest.organizationName}{organizerRequest.decisionNote ? ` · ${organizerRequest.decisionNote}` : ''}</span></div>}
          {myOrganizations.length > 0 && <section className="organizer-owned"><h2>Your organizations</h2><div className="owned-org-list">{myOrganizations.map((org) => <span key={org.id}>{org.name} · Organizer</span>)}</div></section>}
          <form className="hub-form" onSubmit={handleOrganizerRequest}>
            <h2>{myOrganizations.length > 0 || organizerRequest ? 'Register another club or society' : 'Register a club or society'}</h2><p>You can manage multiple clubs and societies from your Club administration page. Your club is activated automatically after the KSh 1,500 monthly subscription is confirmed.</p>
            <label>Your full name<input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Full name"/></label>
            <label>Registration number<input required value={profile.registrationNumber} onChange={(e) => setProfile({ ...profile, registrationNumber: e.target.value })} placeholder="e.g. EDU/123/24"/></label>
            <label>Organization name<input required maxLength={120} value={organizerForm.organizationName} onChange={(e) => setOrganizerForm({ ...organizerForm, organizationName: e.target.value })} placeholder="Club or society name"/></label>
            <label>Organization type<select value={organizerForm.organizationType} onChange={(e) => setOrganizerForm({ ...organizerForm, organizationType: e.target.value })}><option value="club">Club</option><option value="society">Society</option><option value="department">Department</option><option value="student_initiative">Student initiative</option></select></label>
            <label>What does the group do?<textarea maxLength={800} value={organizerForm.description} onChange={(e) => setOrganizerForm({ ...organizerForm, description: e.target.value })} placeholder="Briefly describe the group"/></label>
            <label>Club or society logo<input required type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0]; setOrganizerForm((current) => ({ ...current, logoFile: file || null, logoPreview: file ? URL.createObjectURL(file) : '' })) }}/></label>
            {organizerForm.logoPreview && <img className="club-logo-preview" src={organizerForm.logoPreview} alt="Club logo preview"/>}
            <section className="club-leader-editor"><div className="club-leader-editor-heading"><div><strong>Club leadership</strong><small>Add the leaders who will represent this club or society. Positions can be custom.</small></div><button type="button" className="outline-button" onClick={() => setOrganizerForm((current) => current.leaders.length >= 12 ? current : ({ ...current, leaders: [...current.leaders, { name: '', position: '', photoFile: null, photoPreview: '' }] }))} disabled={organizerForm.leaders.length >= 12}>Add leader</button></div>
            {organizerForm.leaders.map((leader, index) => <div className="club-leader-entry" key={index}><div className="club-leader-entry-heading"><strong>Leader {index + 1}</strong>{organizerForm.leaders.length > 1 && <button type="button" className="student-save-link" onClick={() => setOrganizerForm((current) => ({ ...current, leaders: current.leaders.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}</div><label>Leader name<input required maxLength={100} value={leader.name} onChange={(e) => setOrganizerForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, name: e.target.value } : item) }))} placeholder="Full name"/></label><label>Leader email for admin access<input required type="email" maxLength={180} value={leader.email} onChange={(e) => setOrganizerForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, email: e.target.value } : item) }))} placeholder="leader@example.com"/><small>They sign in with this email and accept the invitation to open the club admin page.</small></label><label>Position<input required maxLength={80} value={leader.position} onChange={(e) => setOrganizerForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, position: e.target.value } : item) }))} placeholder="e.g. Chairperson, Media Lead, or your custom role"/></label><label>Leader photo<input required type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0]; setOrganizerForm((current) => ({ ...current, leaders: current.leaders.map((item, itemIndex) => itemIndex === index ? { ...item, photoFile: file || null, photoPreview: file ? URL.createObjectURL(file) : '' } : item) })) }}/></label>{leader.photoPreview && <img className="club-leader-preview" src={leader.photoPreview} alt={`${leader.name || 'Leader'} photo preview`}/>}</div>)}
            </section>
            <button className="primary-button" type="submit" disabled={eventHubBusy}>{eventHubBusy ? 'Sending request…' : 'Send organizer request'}</button>
          </form>
          {organizerRequest?.status === 'pending' && <div className="hub-empty-card"><h2>We’re reviewing your latest club request</h2><p>You can submit another club or society above while this one is under review. Approved groups will appear in Club administration.</p></div>}
        </section>
      ) : screen === 'studentHome' && activeUser && profileSaved ? (
        <section className="student-portal-page student-home-page">
          <div className="student-home-shell">
            <header className="student-home-header">
              <div className="student-home-brand"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><span><strong>CHUKA COMRADES</strong><small>STUDENT LEARNING HUB</small></span></div>
              <div className="student-home-welcome"><div className="student-profile-mark">{photoPreview || activeUser.photo ? <img src={photoPreview || activeUser.photo} alt=""/> : <span>{(profile.fullName || 'S').trim().slice(0, 1).toUpperCase()}</span>}</div><div><span className="eyebrow">YOUR CAMPUS LEARNING SPACE</span><h1>Welcome, {profile.fullName.split(' ')[0] || 'Comrade'}</h1><p>Explore your units, class schedule and shared revision resources.</p></div></div>
              <div className="student-summary"><span><small>Registration number</small><strong>{profile.registrationNumber}</strong></span><span><small>Course</small><strong>{profile.course}</strong></span><span><small>Department</small><strong>{profile.department}</strong></span><span><small>Year · Semester</small><strong>{profile.yearOfStudy} · {profile.semester}</strong></span></div>
            </header>
            {notice && <p className="form-message success-message student-home-notice" role="status">{notice}</p>}
            {studentModule === 'overview' ? <>
              <div className="student-module-grid">
                <button className="student-module-card student-library-card" type="button" onClick={() => setStudentModule('units')}><span className="student-library-mark"><img src={publicAsset('chukalogo.png')} alt=""/></span><strong>Chuka Comrades E-Library</strong><small>Open your units and browse revision materials across courses</small><b>Explore library →</b></button>
                <button className="student-module-card" type="button" onClick={() => setStudentModule('timetable')}><span>▦</span><strong>Class timetable</strong><small>View your weekly schedule and next lesson</small><b>Open timetable →</b></button>
                <button className="student-module-card" type="button" onClick={() => setStudentModule('hostels')}><span>⌂</span><strong>Hostels</strong><small>Find accommodation information</small><b>Open page →</b></button>
                <a className="student-module-card" href="https://app.myloft.xyz/user/login?institute=ckwejq43l319l09675jlbc250" target="_blank" rel="noopener noreferrer"><span className="myloft-card-mark"><img src={publicAsset('myloft-logo.png')} alt="MyLOFT logo"/></span><strong>University Library</strong><small>Sign in to Chuka University Library via MyLOFT</small><b>Open MyLOFT →</b></a>
              </div>
              {upcomingClassTasks.length > 0 && <section className="upcoming-class-work"><div><span className="eyebrow">CLASS REMINDERS</span><h2>Upcoming assignments, CATs and practicals</h2></div>{upcomingClassTasks.map((task) => <article key={task.id}><span className={`event-category ${task.task_type}`}>{task.task_type === 'cat' ? 'CAT' : task.task_type}</span><strong>{task.title}</strong><small>{task.unit_code ? `${task.unit_code} · ` : ''}{task.unit_name} · {formatClassDate(task.due_at)}</small>{task.topic && <p>{task.topic}</p>}</article>)}</section>}
              {classWorkspace.schedule_changes.length > 0 && <section className="schedule-change-list student-home-schedule-changes"><h3>Timetable updates for your class</h3>{classWorkspace.schedule_changes.slice(0, 3).map((change) => <article key={change.id}><strong>{change.unit_name}</strong><span>{change.message}</span><small>{formatClassDate(change.created_at)}</small></article>)}</section>}
              <div className="student-home-actions"><button type="button" className="outline-button" onClick={() => { setNotice(''); setScreen('student') }}>Edit my student account</button><a className="portal-login-button" href="https://portal.chuka.ac.ke/" target="_blank" rel="noopener noreferrer">Open official Chuka University Student Portal ↗</a><button type="button" className="student-save-link" onClick={() => { const next = !officialPortalSaved; setOfficialPortalSaved(next); window.localStorage.setItem('chuka-comrades-official-portal-saved', String(next)) }}>{officialPortalSaved ? '✓ Official portal saved' : '☆ Save official portal link'}</button></div>
            </> : <section className={`student-module-page${studentModule === 'units' ? ' elibrary-page' : ''}`}>
              <button type="button" className="student-back-button" onClick={() => setStudentModule('overview')}>← Student home</button>
              <span className="eyebrow">CHUKA COMRADES STUDENT AREA</span>
              <h2>{({ timetable: 'Class timetable', units: 'Chuka Comrades E-Library', hostels: 'Hostels', library: 'University Library' })[studentModule]}</h2>
              {['timetable', 'units'].includes(studentModule) && <>
                <p className="class-scope-summary">Shared with {classWorkspace.scope?.course || profile.course} · {classWorkspace.scope?.year_of_study || profile.yearOfStudy} · {classWorkspace.scope?.semester || profile.semester}.</p>
                {classWorkspaceError && <p className="form-message error-message" role="alert">{classWorkspaceError}</p>}
                {classWorkspaceLoading && <p>Loading your class workspace…</p>}
              </>}
              {studentModule === 'timetable' && <div className="class-workspace-section">
                <div className="timetable-document">
                  <header className="timetable-document-header"><div className="timetable-document-brand"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><div><span>CHUKA UNIVERSITY</span><h3>CLASS TIMETABLE</h3><small>CHUKA COMRADES · STUDENT LEARNING HUB</small></div></div><button type="button" className="timetable-print-button" onClick={() => window.print()} aria-label="Print class timetable">Print timetable</button></header>
                  <div className="timetable-document-details"><div><small>COURSE / PROGRAMME</small><strong>{classWorkspace.scope?.course || profile.course}</strong></div><div><small>DEPARTMENT</small><strong>{classWorkspace.scope?.department || profile.department}</strong></div><div><small>YEAR OF STUDY</small><strong>{classWorkspace.scope?.year_of_study || profile.yearOfStudy}</strong></div><div><small>SEMESTER</small><strong>{classWorkspace.scope?.semester || profile.semester}</strong></div></div>
                {nextLesson ? <div className="next-lesson-card"><span className="eyebrow">NEXT LESSON · STARTS IN {nextLessonCountdown}</span><strong>{nextLesson.entry.unit_name}</strong><p>{nextLesson.entry.day_of_week}{nextLesson.entry.lesson_date ? ` · ${nextLesson.entry.lesson_date}` : ''} · {String(nextLesson.entry.start_time).slice(0, 5)} · {nextLesson.entry.venue || 'Venue to be confirmed'}</p></div> : <div className="hub-empty-card timetable-empty"><h2>No upcoming lessons</h2><p>Class reps can add the shared timetable after adding the units.</p></div>}
                {classWorkspace.can_manage && <form className="hub-form class-resource-form" onSubmit={handleTimetableSubmit}>
                  <h3>{timetableForm.entryId ? 'Share a timetable change' : 'Add a lesson to the timetable'}</h3>
                  <p>Choose a unit. Leave the date blank for a weekly lesson; add a date for a one-off lesson or change.</p>
                  <label>Unit<select required value={timetableForm.unitId} onChange={(event) => setTimetableForm((current) => ({ ...current, unitId: event.target.value }))}><option value="">Select a unit</option>{classWorkspace.units.map((unit) => <option key={unit.id} value={unit.id}>{unit.unit_code ? `${unit.unit_code} · ` : ''}{unit.name}</option>)}</select></label>
                  <div className="field-row"><label>Day<select value={timetableForm.day} onChange={(event) => setTimetableForm((current) => ({ ...current, day: event.target.value }))}>{['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day) => <option key={day}>{day}</option>)}</select></label><label>Date (optional)<input type="date" value={timetableForm.date} onChange={(event) => setTimetableForm((current) => ({ ...current, date: event.target.value }))}/></label></div>
                  <div className="field-row"><label>Start time<input required type="time" value={timetableForm.start} onChange={(event) => setTimetableForm((current) => ({ ...current, start: event.target.value }))}/></label><label>End time<input required type="time" value={timetableForm.end} onChange={(event) => setTimetableForm((current) => ({ ...current, end: event.target.value }))}/></label><label>Venue<input maxLength="180" value={timetableForm.venue} onChange={(event) => setTimetableForm((current) => ({ ...current, venue: event.target.value }))} placeholder="Lecture room"/></label></div>
                  {timetableForm.entryId && <label>Change notice for classmates<input maxLength="500" value={timetableForm.changeMessage} onChange={(event) => setTimetableForm((current) => ({ ...current, changeMessage: event.target.value }))} placeholder="e.g. Venue moved to Science Block 2"/></label>}
                  <div className="class-form-actions"><button className="primary-button" type="submit" disabled={classWorkspaceBusy || classWorkspace.units.length === 0}>{classWorkspaceBusy ? 'Saving…' : timetableForm.entryId ? 'Publish timetable change' : 'Add to timetable'}</button>{timetableForm.entryId && <button className="outline-button" type="button" onClick={() => setTimetableForm({ entryId: '', unitId: '', day: 'Monday', date: '', start: '', end: '', venue: '', changeMessage: '' })}>Cancel</button>}</div>
                </form>}
                <div className="weekly-timetable">{['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day) => {
                  const lessons = classWorkspace.timetable.filter((entry) => entry.day_of_week === day)
                  return <section className="timetable-day" key={day}><h3>{day}</h3>{lessons.length ? lessons.map((entry) => <article className="timetable-lesson" key={entry.id}><strong>{entry.unit_code ? `${entry.unit_code} · ` : ''}{entry.unit_name}</strong><span>{String(entry.start_time).slice(0, 5)}–{String(entry.end_time).slice(0, 5)}</span>{entry.lesson_date && <small>{entry.lesson_date}</small>}<small>{entry.venue || 'Venue to be confirmed'}</small>{classWorkspace.can_manage && <button type="button" className="student-save-link" onClick={() => editTimetableEntry(entry)}>Change time or venue</button>}</article>) : <p className="timetable-no-class">No class</p>}</section>
                })}</div>
                {classWorkspace.schedule_changes.length > 0 && <section className="schedule-change-list"><h3>Recent timetable changes</h3>{classWorkspace.schedule_changes.map((change) => <article key={change.id}><strong>{change.unit_name}</strong><span>{change.message}</span><small>{formatClassDate(change.created_at)}</small></article>)}</section>}
                  <footer className="timetable-document-footer"><span>CHUKA COMRADES · SHARED CLASS TIMETABLE</span><span>Check the app for the latest venue and time updates.</span></footer>
                </div>
              </div>}
              {studentModule === 'units' && <div className="class-workspace-section">
                <header className="elibrary-hero"><div className="elibrary-brand"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><div><span>CHUKA COMRADES</span><h2>E-Library</h2><p>Your class learning hub for units, revision notes and shared resources.</p></div></div><div className="elibrary-class-details"><span><small>COURSE</small><strong>{classWorkspace.scope?.course || profile.course}</strong></span><span><small>YEAR · SEMESTER</small><strong>{classWorkspace.scope?.year_of_study || profile.yearOfStudy} · {classWorkspace.scope?.semester || profile.semester}</strong></span></div></header>
                <section className="global-library-search"><div className="library-search-heading"><span className="eyebrow">CHUKA COMRADES E-LIBRARY</span><h3>Find revision materials across courses</h3><p>Search approved notes, CATs, past papers, practicals and learning videos shared by the Chuka community.</p></div><form className="library-search-form" onSubmit={handleLibrarySearch}><input type="search" value={libraryQuery} onChange={(event) => setLibraryQuery(event.target.value)} placeholder="Search a topic, unit code or course"/><select aria-label="Filter resource type" value={libraryCategory} onChange={(event) => setLibraryCategory(event.target.value)}><option value="">All material types</option><option value="notes">Notes</option><option value="cat">CATs</option><option value="past_paper">Past papers</option><option value="practical">Practicals</option><option value="video">Videos</option></select><button className="primary-button" type="submit" disabled={libraryLoading}>{libraryLoading ? 'Searching…' : 'Search library'}</button></form>{libraryError && <p className="library-search-message" role="status">{libraryError}</p>}{librarySelectedVideo && <div className="youtube-player-wrap library-selected-video"><iframe src={embedVideoUrl(librarySelectedVideo.url)} title={librarySelectedVideo.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><div><strong>{librarySelectedVideo.title}</strong><small>{librarySelectedVideo.course} · {librarySelectedVideo.unitName}</small></div></div>}{libraryResults.length > 0 && <div className="library-result-grid">{libraryResults.map((item) => <article className="library-result-card" key={item.id}><img className="revision-materials-logo" src={publicAsset('revision-materials-logo.svg')} alt="Chuka Comrades revision materials"/><div className="library-result-meta"><span className="event-category">{item.category.replaceAll('_',' ')}</span><small>{item.year_of_study} · {item.semester}</small></div><h4>{item.title}</h4><p><strong>{item.course}</strong></p><p>{item.unit_code ? `${item.unit_code} · ` : ''}{item.unit_name}</p>{item.description && <small>{item.description}</small>}{item.category === 'video' ? <button type="button" className="outline-button" onClick={() => setLibrarySelectedVideo({ url: item.source_url, title: item.title, course: item.course, unitName: item.unit_name })}>Watch in the library</button> : item.original_name && <button type="button" className="outline-button" onClick={() => void openLearningFile(item.id)}>Open {item.original_name}</button>}</article>)}</div>}</section>
                {classWorkspace.can_manage && <form className="hub-form class-resource-form" onSubmit={handleUnitSubmit}><h3>Add a unit for your class</h3><div className="field-row"><label>Unit name<input required maxLength="180" value={unitForm.name} onChange={(event) => setUnitForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Data Structures"/></label><label>Unit code<input maxLength="40" value={unitForm.code} onChange={(event) => setUnitForm((current) => ({ ...current, code: event.target.value }))} placeholder="e.g. CSC 210"/></label></div><div className="field-row"><label>Lecturer<input maxLength="180" value={unitForm.lecturer} onChange={(event) => setUnitForm((current) => ({ ...current, lecturer: event.target.value }))}/></label><label>Unit details<input maxLength="1200" value={unitForm.description} onChange={(event) => setUnitForm((current) => ({ ...current, description: event.target.value }))}/></label></div><button className="primary-button" type="submit" disabled={classWorkspaceBusy}>{classWorkspaceBusy ? 'Saving…' : 'Add unit'}</button></form>}
                {classWorkspace.units.length > 0 && <div className="elibrary-units-heading"><div><span>YOUR STUDY SPACE</span><h3>Units in your class</h3></div><small>Select a unit to open its library page.</small></div>}
                {classWorkspace.units.length === 0 && !classWorkspaceLoading ? <div className="hub-empty-card"><h2>No units have been added</h2><p>A class rep can add the shared units here. Lessons, assignments and learning resources will connect to those units.</p></div> : <div className="unit-picker">{classWorkspace.units.map((unit) => <button type="button" key={unit.id} className={`unit-picker-card${String(selectedUnitId) === String(unit.id) ? ' active' : ''}`} onClick={() => { setSelectedUnitId(unit.id); setUnitSection('assignments') }}><strong>{unit.unit_code ? `${unit.unit_code} · ` : ''}{unit.name}</strong><small>{unit.lecturer || 'Course unit'}</small></button>)}</div>}
                {selectedUnit && <section className="unit-detail"><header><span className="eyebrow">UNIT WORKSPACE</span><h3>{selectedUnit.unit_code ? `${selectedUnit.unit_code} · ` : ''}{selectedUnit.name}</h3>{selectedUnit.lecturer && <p>Lecturer: {selectedUnit.lecturer}</p>}</header>
                  <div className="unit-section-tabs">{[['assignments','Assignments'],['cat','CATs'],['past_paper','Past Papers'],['video','Watch to Learn'],['practical','Practicals'],['notes','Notes'],['wikipedia','Wikipedia']].map(([key,label]) => <button type="button" key={key} className={unitSection === key ? 'active' : ''} onClick={() => { setUnitSection(key); if (['assignments','cat','practical'].includes(key)) setTaskForm((current) => ({ ...current, type: key === 'assignments' ? 'assignment' : key })); if (['cat','past_paper','video','practical','notes'].includes(key)) setMaterialForm((current) => ({ ...current, unitId: String(selectedUnit.id), category: key })) }}>{label}</button>)}</div>
                  {['assignments','cat','practical'].includes(unitSection) && <>
                    {classWorkspace.can_manage && <form className="hub-form class-resource-form task-create-form" onSubmit={handleTaskSubmit}>
                      <h3>Add an assignment or reminder</h3><div className="field-row"><label>Type<select value={taskForm.type} onChange={(event) => setTaskForm((current) => ({ ...current, type: event.target.value }))}><option value="assignment">Assignment</option><option value="cat">CAT reminder</option><option value="practical">Practical reminder</option></select></label><label>Title<input required maxLength="180" value={taskForm.title} onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))} placeholder="Assignment 1 / CAT 1"/></label><label>Date and time<input required type="datetime-local" value={taskForm.dueAt} onChange={(event) => setTaskForm((current) => ({ ...current, dueAt: event.target.value }))}/></label></div>
                      <label>What it covers<input maxLength="500" value={taskForm.topic} onChange={(event) => setTaskForm((current) => ({ ...current, topic: event.target.value }))} placeholder="Topic or practical activity"/></label><label>Instructions<textarea maxLength="4000" value={taskForm.instructions} onChange={(event) => setTaskForm((current) => ({ ...current, instructions: event.target.value }))} placeholder="Details for your classmates"/></label>
                      {taskForm.type === 'assignment' && <><label>Submission method<select value={taskForm.submissionMethod} onChange={(event) => setTaskForm((current) => ({ ...current, submissionMethod: event.target.value }))}><option value="physical">Physical submission</option><option value="upload">Upload submission in the app</option><option value="lecturer_email">Email to lecturer</option></select></label>{taskForm.submissionMethod !== 'upload' && <label>{taskForm.submissionMethod === 'lecturer_email' ? 'Lecturer email address' : 'Where to submit'}<input required maxLength="500" type={taskForm.submissionMethod === 'lecturer_email' ? 'email' : 'text'} value={taskForm.submissionDetails} onChange={(event) => setTaskForm((current) => ({ ...current, submissionDetails: event.target.value }))} placeholder={taskForm.submissionMethod === 'lecturer_email' ? 'lecturer@chuka.ac.ke' : 'Office, room, or hand-in location'}/></label>}</>}
                      <button className="primary-button" type="submit" disabled={classWorkspaceBusy}>{classWorkspaceBusy ? 'Saving…' : 'Share with class'}</button>
                    </form>}
                    <div className="class-resource-list">{classWorkspace.tasks.filter((task) => String(task.unit_id) === String(selectedUnit.id) && task.task_type === (unitSection === 'assignments' ? 'assignment' : unitSection)).map((task) => <article className="class-task-card" key={task.id}><div className="class-task-heading"><div><span className="event-category">{task.task_type === 'cat' ? 'CAT reminder' : task.task_type}</span><h4>{task.title}</h4></div><strong>{formatClassDate(task.due_at)}</strong></div>{task.topic && <p><b>Topic:</b> {task.topic}</p>}{task.instructions && <p>{task.instructions}</p>}{task.task_type === 'assignment' && <p><b>Submit:</b> {task.submission_method === 'lecturer_email' ? <a href={`mailto:${task.submission_details}`}>{task.submission_details}</a> : task.submission_method === 'upload' ? 'Upload the file here' : task.submission_details}</p>}
                      {task.task_type === 'assignment' && task.submission_method === 'upload' && <form className="task-upload-form" onSubmit={(event) => void handleTaskSubmission(event, task.id)}><label>Upload your submission<input name="submission" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" required/></label><button className="outline-button" type="submit" disabled={classWorkspaceBusy}>{task.submission_name ? 'Replace submission' : 'Submit assignment'}</button>{task.submission_name && <><small>Submitted: {task.submission_name}</small><button type="button" className="student-save-link" onClick={() => void openLearningFile(task.submission_id, true)}>Open my submission</button></>}</form>}
                      <label className="task-progress-label">My tracker<select value={task.progress_status} onChange={(event) => void updateTaskProgress(task.id, event.target.value)}><option value="to_do">To do</option><option value="in_progress">In progress</option><option value="done">Done / submitted</option></select></label>
                    </article>)}</div>{classWorkspace.tasks.filter((task) => String(task.unit_id) === String(selectedUnit.id) && task.task_type === (unitSection === 'assignments' ? 'assignment' : unitSection)).length === 0 && <p>No {unitSection === 'assignments' ? 'assignments' : `${unitSection.toUpperCase()} reminders`} have been added for this unit.</p>}
                  </>}
                  {['notes','cat','past_paper','practical','video'].includes(unitSection) && <>
                    <form className="hub-form class-resource-form material-upload-form" onSubmit={handleMaterialSubmit}><h3>Share {unitSection === 'past_paper' ? 'a past paper' : unitSection === 'video' ? 'a learning video' : unitSection === 'cat' ? 'a CAT resource' : unitSection === 'practical' ? 'a practical resource' : 'notes'}</h3><p>Students can contribute. A class rep reviews it before it is shared with the class.</p>
                      <input type="hidden" value={materialForm.unitId || selectedUnit.id} readOnly/><div className="field-row"><label>Type<select value={materialForm.category} onChange={(event) => setMaterialForm((current) => ({ ...current, category: event.target.value }))}><option value="notes">Notes</option><option value="cat">CAT resource</option><option value="past_paper">Past paper</option><option value="practical">Practical</option><option value="video">Video</option></select></label><label>Title<input required maxLength="180" value={materialForm.title} onChange={(event) => setMaterialForm((current) => ({ ...current, unitId: String(selectedUnit.id), title: event.target.value }))} placeholder="Describe this resource"/></label></div>
                      {materialForm.category === 'video' ? <label>YouTube video link<input type="url" required value={materialForm.sourceUrl} onChange={(event) => setMaterialForm((current) => ({ ...current, unitId: String(selectedUnit.id), sourceUrl: event.target.value }))} placeholder="https://www.youtube.com/watch?v=…"/></label> : <label>File (PDF, Word, PowerPoint, JPG or PNG · max 15 MB)<input type="file" required accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" onChange={(event) => { setMaterialFile(event.target.files?.[0] || null); setMaterialForm((current) => ({ ...current, unitId: String(selectedUnit.id) })) }}/></label>}
                      <label>Description<textarea maxLength="1200" value={materialForm.description} onChange={(event) => setMaterialForm((current) => ({ ...current, unitId: String(selectedUnit.id), description: event.target.value }))} placeholder="Optional context for classmates"/></label><button className="primary-button" type="submit" disabled={classWorkspaceBusy}>{classWorkspaceBusy ? 'Uploading…' : 'Submit for class rep approval'}</button>
                    </form>
                    {unitSection === 'video' && <section className="youtube-study-panel"><div className="youtube-study-heading"><span className="eyebrow">WATCH TO LEARN</span><h3>Search learning videos</h3><p>Find a lesson for {selectedUnit.name} and watch it here.</p></div><form className="youtube-search-form" onSubmit={handleYoutubeSearch}><input type="search" value={youtubeQuery} onChange={(event) => setYoutubeQuery(event.target.value)} placeholder={`${selectedUnit.name} lecture`} minLength={2} required/><button className="primary-button" type="submit" disabled={youtubeLoading}>{youtubeLoading ? 'Searching…' : 'Search YouTube'}</button></form>{youtubeError && <p className="form-message error-message" role="alert">{youtubeError}</p>}{youtubeSelected && <div className="youtube-player-wrap"><iframe src={`https://www.youtube.com/embed/${youtubeSelected.id}`} title={youtubeSelected.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><div><strong>{youtubeSelected.title}</strong><small>{youtubeSelected.channelTitle}</small></div></div>}{youtubeResults.length > 0 && <div className="youtube-result-grid">{youtubeResults.map((video) => <button type="button" className={`youtube-result-card${youtubeSelected?.id === video.id ? ' active' : ''}`} key={video.id} onClick={() => setYoutubeSelected(video)}><img src={video.thumbnail} alt="" loading="lazy"/><span className="youtube-play-mark">▶</span><strong>{video.title}</strong><small>{video.channelTitle}</small></button>)}</div>}</section>}
                    {classWorkspace.can_manage && classWorkspace.pending_materials.filter((item) => String(item.unit_id) === String(selectedUnit.id)).length > 0 && <section className="material-review-queue"><h4>Waiting for your review</h4>{classWorkspace.pending_materials.filter((item) => String(item.unit_id) === String(selectedUnit.id)).map((item) => <article key={item.id}><div><strong>{item.title}</strong><small>{item.category.replaceAll('_',' ')} · {item.original_name || 'Video link'}</small></div><button type="button" className="outline-button" disabled={classWorkspaceBusy} onClick={() => void reviewLearningMaterial(item.id, 'rejected')}>Reject</button><button type="button" className="primary-button" disabled={classWorkspaceBusy} onClick={() => void reviewLearningMaterial(item.id, 'approved')}>Approve</button></article>)}</section>}
                    <div className="class-resource-list">{classWorkspace.materials.filter((item) => String(item.unit_id) === String(selectedUnit.id) && item.category === unitSection).map((item) => <article className="class-material-card" key={item.id}><div className="class-material-identity"><img className="revision-materials-logo" src={publicAsset('revision-materials-logo.svg')} alt="Chuka Comrades revision materials"/><div><span className="event-category">{item.category.replaceAll('_',' ')}</span><h4>{item.title}</h4>{item.description && <p>{item.description}</p>}{item.approval_status === 'pending' && <small>Waiting for a class rep to approve this contribution.</small>}</div></div>{item.category === 'video' ? <div className="class-video-frame"><iframe src={embedVideoUrl(item.source_url)} title={item.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div> : item.original_name && <button type="button" className="outline-button" onClick={() => void openLearningFile(item.id)}>Open {item.original_name}</button>}</article>)}</div>
                    {classWorkspace.materials.filter((item) => String(item.unit_id) === String(selectedUnit.id) && item.category === unitSection).length === 0 && <p>No approved {unitSection.replaceAll('_',' ')} resources yet. You can contribute one above.</p>}
                  </>}
                  {unitSection === 'wikipedia' && <section className="wikipedia-search"><p>Search Wikipedia for background reading on this unit.</p><label>Search Wikipedia<input type="search" value={wikiQuery} onChange={(event) => setWikiQuery(event.target.value)} placeholder={`Search ${selectedUnit.name}`}/></label>{wikiLoading && <small>Searching Wikipedia…</small>}{wikiResults.map((result) => <article key={result.pageid}><a href={`https://en.wikipedia.org/?curid=${result.pageid}`} target="_blank" rel="noopener noreferrer">{result.title} ↗</a><p>{result.extract}</p></article>)}</section>}
                </section>}
                {classWorkspace.can_manage && classWorkspace.pending_materials.length > 0 && <p className="role-review-note">Pending uploads are reviewed from their unit’s Notes, CATs, Past Papers, Practicals, or Watch to Learn section.</p>}
              </div>}
              {studentModule === 'hostels' && <><StudentAccommodationPanel hostels={publicHostels}/><HostelBrowse hostels={publicHostels} loading={publicHostelsLoading} error={publicHostelsError} onRetry={() => void loadPublicHostels()}/></>}
              {studentModule === 'library' && <><p>Sign in to Chuka University Library through MyLOFT.</p><a className="portal-login-button" href="https://app.myloft.xyz/user/login?institute=ckwejq43l319l09675jlbc250" target="_blank" rel="noopener noreferrer">Open Chuka University Library ↗</a></>}
            </section>}
          </div>
        </section>
      ) : screen === 'student' && activeUser ? (
        <section className="student-portal-page">
          <div className="auth-card student-portal-card">
            <div className="student-profile-mark">
              {photoPreview || activeUser.photo
                ? <img src={photoPreview || activeUser.photo} alt={`${activeUser.name || 'Your'} profile`} />
                : <span>{(activeUser.name || activeUser.email || 'S').trim().slice(0, 1).toUpperCase()}</span>}
            </div>
            <span className="eyebrow">CHUKA COMRADES · STUDENT AREA</span>
            <h1>Chuka Comrades Student Area</h1>
            <p className="portal-welcome">This section is part of Chuka Comrades, not the official Chuka University Student Portal.</p>
            <p className="portal-signed-in">Signed in as {activeUser.email}</p>
            <h2 className="student-account-heading">Chuka Comrades student account</h2>
            <form onSubmit={(event) => saveProfile(event, 'student')}>
              <label>Full name<input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Your full name"/></label>
              <label>Account type<select value={profile.accountType} onChange={(e) => setProfile({ ...profile, accountType: e.target.value })}><option value="student">Student</option><option value="class_rep">Class representative</option></select></label>
              {profile.accountType === 'class_rep' && <p className="role-review-note">Class representative tools activate when you save your student profile. You can switch back to Student at any time.</p>}
              <label>Phone number<input required type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+254 7..."/></label>
              <label>Registration number<input required value={profile.registrationNumber} onChange={(e) => setProfile({ ...profile, registrationNumber: e.target.value })} placeholder="e.g. EDU/123/24" autoComplete="off"/></label>
              <label>Department<input required list="chuka-departments" value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} placeholder="Search and choose your department" autoComplete="off"/></label>
              <datalist id="chuka-departments">{CHUKA_DEPARTMENTS.map((department) => <option key={department} value={department}/>)}</datalist>
              <label>Course / programme<input required list="chuka-programmes" value={profile.course} onChange={(e) => { const course = e.target.value; const match = CHUKA_PROGRAMMES.find((item) => item.name === course); setProfile((current) => ({ ...current, course, ...(match?.department ? { department: match.department } : {}) })) }} placeholder="Search the official Chuka programme list" autoComplete="off"/><small>If your programme is not listed, enter its official name and choose your department above.</small></label>
              <datalist id="chuka-programmes">{CHUKA_PROGRAMMES.map((programme) => <option key={programme.name} value={programme.name} label={programme.department ? `${programme.department} — ${programme.name}` : programme.name}/>)}</datalist>
              <a className="official-course-link" href={CHUKA_COURSE_DIRECTORY_URL} target="_blank" rel="noopener noreferrer">View Chuka University's official course directory ↗</a>
              <label>Year of study<select value={profile.yearOfStudy} onChange={(e) => setProfile({ ...profile, yearOfStudy: e.target.value })}><option value="">Select your year</option>{['Year 1','Year 2','Year 3','Year 4','Year 5','Year 6'].map((year) => <option key={year}>{year}</option>)}</select></label>
              <label>Semester<select value={profile.semester} onChange={(e) => setProfile({ ...profile, semester: e.target.value })}><option value="">Select semester</option>{['Semester 1','Semester 2','Semester 3'].map((semester) => <option key={semester} value={semester}>{semester}</option>)}</select></label>
              <label>WhatsApp number<input required type="tel" value={profile.whatsappNumber} onChange={(e) => setProfile({ ...profile, whatsappNumber: e.target.value })} placeholder="+254 7..."/></label>
              {error && <p className="form-message error-message">{error}</p>}
              {notice && <p className="form-message success-message">{notice}</p>}
              <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : profileSaved ? 'Save student account details' : 'Create Chuka Comrades student account'}</button>
            </form>
            <div className="student-portal-footer">© {new Date().getFullYear()} Chuka Comrades</div>
          </div>
        </section>
      ) : screen === 'settings' && activeUser ? (
        <section className="auth-layout profile-layout">
          <div className="auth-intro">
            <span className="eyebrow">ACCOUNT SETTINGS</span>
            <h1>Make this account yours.</h1>
            <p>Update your profile photo and manage how you sign in.</p>
          </div>
          <div className="auth-card profile-card settings-card">
            <div className="card-heading">
              <span className="eyebrow">SETTINGS</span>
              <h2>Profile and security</h2>
              <p>Signed in as {activeUser.email}</p>
            </div>
            <button className="outline-button profile-student-link" type="button" onClick={() => setScreen('student')}>Open Chuka Comrades student details</button>
            <form onSubmit={(event) => saveProfile(event, 'settings')}>
              <label className="photo-picker">
                <span className="photo-circle">{photoPreview ? <img src={photoPreview} alt="Profile preview"/> : activeUser.photo ? <img src={activeUser.photo} alt="Current profile"/> : <GoogleMark />}</span>
                <span><strong>Change profile photo</strong><small>JPG, PNG or WEBP · up to 5 MB</small></span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto}/>
              </label>
              <label>Display name<input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Your full name"/></label>
              <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile settings'}</button>
            </form>
            <section className="account-link-panel">
              {firebaseUser.providerData.some((provider) => provider.providerId === 'password') || passwordLinked ? (
                <>
                  <strong>Change password</strong>
                  <p>Enter your current password and choose a new one.</p>
                  <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password"/></label>
                  <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters"/></label>
                  <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} placeholder="Enter the new password again"/></label>
                  <button className="primary-button" type="button" onClick={handleChangePassword} disabled={busy}>{busy ? 'Please wait…' : 'Change password'}</button>
                </>
              ) : (
                <>
                  <strong>Add email and password sign-in</strong>
                  <p>Set a password for {firebaseUser.email} to sign in with either Google or email. Both methods will use the same account.</p>
                  <label>Password<input type="password" autoComplete="new-password" minLength={8} value={linkPassword} onChange={(e) => setLinkPassword(e.target.value)} placeholder="At least 8 characters"/></label>
                  <label>Confirm password<input type="password" autoComplete="new-password" minLength={8} value={confirmLinkPassword} onChange={(e) => setConfirmLinkPassword(e.target.value)} placeholder="Enter the password again"/></label>
                  <button className="primary-button" type="button" onClick={handleLinkEmailPassword} disabled={busy}>{busy ? 'Please wait…' : 'Add password to this account'}</button>
                </>
              )}
            </section>
            {error && <p className="form-message error-message">{error}</p>}
            {notice && <p className="form-message success-message">{notice}</p>}
          </div>
        </section>
      ) : screen === 'profile' && activeUser ? (
        <section className="auth-layout profile-layout">
          <div className="auth-intro">
            <span className="eyebrow">LET'S GET YOU SET UP</span>
            <h1>Your campus profile starts here.</h1>
            <p>Set your profile name. Student contact and study details belong in Chuka Student.</p>
            <div className="intro-points">
              <span>✓ One account across modules</span>
              <span>✓ Your details stay associated with your sign-in</span>
              <span>✓ You can update your profile later</span>
            </div>
          </div>
          <div className="auth-card profile-card">
            <div className="card-heading">
              <span className="eyebrow">PROFILE SETUP</span>
              <h2>Set your profile name</h2>
              <p>Signed in as {activeUser.email}</p>
            </div>
            <form onSubmit={saveProfile}>
              <label>Full name<input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Your full name"/></label>
              {error && <p className="form-message error-message">{error}</p>}
              {notice && <p className="form-message success-message">{notice}</p>}
              <button className="primary-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile and continue"}</button>
              <p className="privacy-note">Your profile is stored in Chuka Comrades and protected by row-level access policies.</p>
            </form>
          </div>
        </section>
      ) : (
        <section className={`auth-layout${managerPortalLogin ? ' manager-portal-layout' : ''}${!managerPortalLogin && mode === 'signup' && authAccountType === 'user' ? ' signup-library-layout' : ''}`}>
          <div className={`auth-intro${!managerPortalLogin && mode === 'signup' && authAccountType === 'user' ? ' signup-library-intro' : ''}`} style={!managerPortalLogin && mode === 'signup' && authAccountType === 'user' ? { '--student-library-image': `url("${publicAsset('student-library.avif')}")` } : undefined}>
            {managerPortalLogin ? <>
              <span className="eyebrow">CHUKA COMRADES · ACCOMMODATION</span>
              <h1>Student housing,<br/><em>managed with care.</em></h1>
              <p>A dedicated workspace for reviewing landlord applications and supporting student accommodation.</p>
              <div className="intro-points"><span>✓ Review landlord registrations</span><span>✓ Follow accommodation requests</span><span>✓ Keep verified hostel records up to date</span></div>
              <div className="manager-portal-crest"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><span>CHUKA UNIVERSITY</span></div>
            </> : mode === 'signup' && authAccountType === 'user' ? <>
              <div className="signup-library-brand">
                <img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/>
                <div><span>CHUKA COMRADES STUDENT</span><h1>Student<br/><em>Library</em></h1></div>
              </div>
              <p>Your Chuka Comrades account opens your class, timetable and student learning resources.</p>
            </> : <>
              <span className="eyebrow">CHUKA COMRADES · NEXT GEN</span>
              <h1>Campus life,<br/><em>all connected.</em></h1>
              <p>One home for your campus community, events, organisations, opportunities and student services.</p>
              <div className="intro-points">
                <span>✓ One account for every module</span>
                <span>✓ Built around the Chuka community</span>
                <span>✓ Your campus. Your community.</span>
              </div>
              <div className="intro-crest"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/></div>
            </>}
          </div>

          <div className="auth-card">
            <div className="card-heading">
              {managerPortalLogin ? <div className="landlord-auth-brand manager-auth-brand"><img src={publicAsset('chukalogo.png')} alt="Chuka University crest"/><span><strong>Chuka Accommodation</strong><small>STUDENT ACCOMMODATION MANAGER</small></span></div> : authAccountType === 'landlord' ? <div className="landlord-auth-brand"><img src={publicAsset('hostel-logo.jpg')} alt="Chuka Hostel Connect logo"/><span><strong>Chuka Hostel Connect</strong><small>LANDLORD PORTAL</small></span></div> : <Brand/>}
              <span className="eyebrow">{managerPortalLogin ? 'MANAGER ACCESS' : authAccountType === 'landlord' ? 'LANDLORD ACCESS' : mode === 'signup' ? 'JOIN THE COMMUNITY' : 'WELCOME BACK'}</span>
              <h2>{managerPortalLogin ? 'Student Accommodation Manager' : mode === 'signup' ? authAccountType === 'landlord' ? 'Create landlord account' : 'Create your account' : authAccountType === 'landlord' ? 'Landlord sign in' : 'Sign in to continue'}</h2>
              <p>{managerPortalLogin ? 'Sign in to review accommodation applications and manage student housing support.' : mode === 'signup' ? authAccountType === 'landlord' ? 'Create your landlord login to register your hostel.' : 'Start with one account for your campus life.' : authAccountType === 'landlord' ? 'Sign in to manage your landlord application and hostel listings.' : 'Access your Chuka Comrades account.'}</p>
            </div>

            <button className="google-button google-signin-button" type="button" onClick={() => handleGoogleSignIn(authAccountType, mode)} disabled={busy} aria-label={authAccountType === 'landlord' ? 'Sign in with Google as a landlord' : 'Sign in with Google'}>
              <GoogleMark/> Sign in with Google
            </button>
            <div className="separator"><span>or continue with email</span></div>

            {!managerPortalLogin && <div className="auth-mode-switch" role="tablist" aria-label="Account access">
              <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={() => { clearMessages(); setMode('signin') }}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => { clearMessages(); setMode('signup') }}>Create account</button>
            </div>}

            <form onSubmit={(event) => handleEmailSubmit(event, { accountType:authAccountType, submitMode:mode })}>
              {mode === 'signup' && (
                <label>Full name<input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Enter your full name" required/></label>
              )}
              <label>Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required/></label>
              <label>Password
                <span className="password-wrap">
                  <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'Create a strong password' : 'Enter your password'} minLength={mode === 'signup' ? 8 : undefined} required/>
                  <button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button>
                </span>
              </label>
              {mode === 'signup' && (
                <div className="password-strength">
                  <div className="strength-bars">{[1,2,3,4].map((n) => <span key={n} className={strength >= n ? `filled strength-${strength}` : ''}/>)}</div>
                  <small>{password.length === 0 ? 'Use at least 8 characters' : strength < 2 ? 'Weak password' : strength < 4 ? 'Getting stronger' : 'Strong password'}</small>
                </div>
              )}
              {mode === 'signin' && <button type="button" className="forgot-button" onClick={() => handleForgotPassword(email)} disabled={busy}>Forgot password?</button>}
              {error && <p className="form-message error-message">{error}</p>}
              {notice && <p className="form-message success-message">{notice}</p>}
              <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
            </form>
            {mode === 'signup' && <p className="role-review-note auth-role-note">{authAccountType === 'landlord' ? 'After creating your account, submit your hostel details and verification documents for manager review.' : 'Student or Class representative is selected in the Chuka Comrades student area after account creation.'}</p>}
            {managerPortalLogin && <button type="button" className="manager-login-back" onClick={closeManagerLogin}>Back to community sign in</button>}
            <p className="terms-note">By continuing, you agree to use the platform respectfully and keep your account secure.</p>
          </div>
        </section>
      )}

          {activeUser && appAccountType === 'user' && profileSaved && !['landlordManager', 'landlordAdmin'].includes(screen) && <WhatsAppHelper user={activeUser}/>}
      <footer className={`footer${!activeUser && screen === 'signin' ? ' landing-footer' : ''}`}>
        {!activeUser && screen === 'signin' && !managerPortalLogin && <button type="button" className="manager-portal-entry" onClick={openManagerLogin}><img src={publicAsset('chukalogo.png')} alt=""/><span><strong>Student Accommodation Manager</strong><small>Open the manager sign-in portal</small></span><span className="manager-entry-arrow" aria-hidden="true">→</span></button>}
        <div className="footer-credits"><span>© {new Date().getFullYear()} Chuka Comrades</span><span>Built for the Chuka community</span></div>
      </footer>
    </main>
  )
}

export default App
