import { useCallback, useEffect, useState } from 'react'
import { printHostelReceipt } from '../lib/hostelReceipt'
import './AccommodationManagerDashboard.css'

const sections = [
  { id: 'overview', label: 'Overview', icon: '▦' },
  { id: 'students', label: 'Find a student', icon: '⌕' },
  { id: 'rooms', label: 'Rooms & roommates', icon: '⌂' },
  { id: 'payments', label: 'Payment records', icon: 'KSh' },
  { id: 'hostels', label: 'Find a hostel', icon: '⌂' },
  { id: 'issues', label: 'Escalated issues', icon: '⚒' },
  { id: 'notifications', label: 'Notifications', icon: '♧' },
]

function money(value) {
  return `KSh ${Number(value || 0).toLocaleString()}`
}

function statusLabel(value) {
  if (!value) return 'No payment recorded'
  return String(value).replaceAll('_', ' ')
}

function ManagerMessage({ error, notice }) {
  if (error) return <p className="manager-dashboard-message error" role="alert">{error}</p>
  if (notice) return <p className="manager-dashboard-message success" role="status">{notice}</p>
  return null
}

export default function AccommodationManagerDashboard({ request, logoUrl, onOpenApplications }) {
  const [section, setSection] = useState('overview')
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [registration, setRegistration] = useState('')
  const [studentResults, setStudentResults] = useState([])
  const [studentLoading, setStudentLoading] = useState(false)
  const [hostelQuery, setHostelQuery] = useState('')
  const [hostelResults, setHostelResults] = useState([])
  const [hostelLoading, setHostelLoading] = useState(false)
  const [issueNotes, setIssueNotes] = useState({})
  const [rooming, setRooming] = useState(null)
  const [roomingLoading, setRoomingLoading] = useState(false)
  const [paymentRecords, setPaymentRecords] = useState(null)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentQuery, setPaymentQuery] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [paymentPage, setPaymentPage] = useState(1)

  const refreshDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await request('GET', null, '?view=dashboard')
      setDashboard(result)
    } catch (requestError) {
      setError(requestError.message || 'The accommodation overview could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => { const timer = window.setTimeout(() => void refreshDashboard(), 0); return () => window.clearTimeout(timer) }, [refreshDashboard])

  async function searchStudent(event) {
    event.preventDefault()
    if (registration.trim().length < 2) return
    setStudentLoading(true)
    setError('')
    setNotice('')
    try {
      const result = await request('GET', null, `?view=student&registration=${encodeURIComponent(registration.trim())}`)
      setStudentResults(result.students || [])
    } catch (requestError) {
      setError(requestError.message || 'Student search could not be completed.')
      setStudentResults([])
    } finally {
      setStudentLoading(false)
    }
  }

  async function searchHostels(event) {
    event.preventDefault()
    if (hostelQuery.trim().length < 2) return
    setHostelLoading(true)
    setError('')
    setNotice('')
    try {
      const result = await request('GET', null, `?view=hostels&q=${encodeURIComponent(hostelQuery.trim())}`)
      setHostelResults(result.hostels || [])
    } catch (requestError) {
      setError(requestError.message || 'Hostel search could not be completed.')
      setHostelResults([])
    } finally {
      setHostelLoading(false)
    }
  }

  async function loadRooming() {
    setRoomingLoading(true)
    setError('')
    try { setRooming(await request('GET', null, '?view=rooming')) }
    catch (requestError) { setError(requestError.message || 'Room and roommate records could not be loaded.') }
    finally { setRoomingLoading(false) }
  }

  async function loadPayments(page = 1, status = paymentStatus, query = paymentQuery) {
    setPaymentLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ view: 'payments', page: String(page), status, q: query.trim() })
      setPaymentRecords(await request('GET', null, `?${params.toString()}`))
      setPaymentPage(page)
    } catch (requestError) { setError(requestError.message || 'Payment records could not be loaded.') }
    finally { setPaymentLoading(false) }
  }

  async function updateIssue(issue, status) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await request('POST', { action: 'manager_update_issue', issue_id: issue.id, status, note: issueNotes[issue.id] || '' })
      setNotice(result.message || 'Issue updated.')
      await refreshDashboard()
    } catch (requestError) {
      setError(requestError.message || 'The escalated issue could not be updated.')
    } finally {
      setBusy(false)
    }
  }

  async function markNotificationsRead() {
    setBusy(true)
    setError('')
    try {
      await request('POST', { action: 'mark_manager_notifications_read' })
      await refreshDashboard()
      setNotice('Notifications marked as read.')
    } catch (requestError) {
      setError(requestError.message || 'Notifications could not be updated.')
    } finally {
      setBusy(false)
    }
  }

  const metrics = dashboard?.metrics || {}
  const issues = dashboard?.issues || []
  const notifications = dashboard?.notifications || []
  const unreadCount = notifications.filter((item) => !item.read_at).length

  return <section className="manager-dashboard" aria-label="Student accommodation manager dashboard">
    <header className="manager-dashboard-heading">
      <div className="manager-dashboard-brand"><img src={logoUrl} alt="Chuka University crest"/><span><small>CHUKA COMRADES · ACCOMMODATION</small><h1>Student Accommodation Manager</h1><p>Support students and oversee verified accommodation across Chuka.</p></span></div>
      <div className="manager-dashboard-controls"><span><i/> Accommodation records</span><button type="button" onClick={onOpenApplications}>Review landlord applications · {Number(metrics.pending_landlords || 0)}</button><button type="button" onClick={() => void refreshDashboard()} disabled={loading || busy}>{loading ? 'Refreshing…' : 'Refresh data'}</button></div>
    </header>

    <ManagerMessage error={error} notice={notice}/>

    <div className="manager-dashboard-stats">
      {[
        ['♙', 'Active students', metrics.students, 'green'],
        ['⌂', 'Verified hostels', metrics.hostels, 'blue'],
        ['▤', 'Registered rooms', metrics.rooms, 'mint'],
        ['↗', 'New applications', metrics.pending_landlords, 'amber'],
        ['▣', 'Pending bookings', metrics.pending_bookings, 'violet'],
        ['⚒', 'Escalated issues', metrics.escalated_issues, 'coral'],
      ].map(([icon, label, value, tone]) => <article key={label} className={Number(value) > 0 && ['New applications', 'Pending bookings', 'Escalated issues'].includes(label) ? 'attention' : ''}><span className={`manager-stat-icon ${tone}`}>{icon}</span><span><small>{label}</small><strong>{loading && !dashboard ? '—' : Number(value || 0).toLocaleString()}</strong></span></article>)}
    </div>

    <div className="manager-dashboard-layout">
      <nav className="manager-dashboard-nav" aria-label="Accommodation manager sections">
        {sections.map((item) => <button type="button" key={item.id} className={section === item.id ? 'selected' : ''} onClick={() => { setSection(item.id); setError(''); setNotice(''); if (item.id === 'rooms') void loadRooming(); if (item.id === 'payments') void loadPayments(1) }} aria-current={section === item.id ? 'page' : undefined}><span>{item.icon}</span>{item.label}{item.id === 'issues' && issues.length > 0 && <b>{issues.length}</b>}{item.id === 'notifications' && unreadCount > 0 && <b>{unreadCount}</b>}</button>)}
      </nav>

      <div className="manager-dashboard-content" aria-live="polite">
        {section === 'overview' && <>
          <div className="manager-section-title"><div><span className="eyebrow">ACCOMMODATION OVERVIEW</span><h2>Today across Chuka</h2><p>Use the shortcuts to find a student, locate a hostel, or follow up on an escalated issue.</p></div></div>
          <div className="manager-overview-grid">
            <button type="button" onClick={() => setSection('students')}><span>⌕</span><strong>Find a student</strong><small>Look up a registration number, room, and payment status.</small><b>Search students →</b></button>
            <button type="button" onClick={() => setSection('hostels')}><span>⌂</span><strong>Find a hostel</strong><small>Check a verified property, room types, and landlord contact.</small><b>Search hostels →</b></button>
            <button type="button" onClick={() => setSection('issues')}><span>⚒</span><strong>Escalated issues</strong><small>Follow unresolved student complaints that need manager attention.</small><b>{issues.length} waiting →</b></button>
          </div>
          <section className="manager-recent-panel"><header><div><span className="eyebrow">LATEST ACTIVITY</span><h3>Recent accommodation notifications</h3></div><button type="button" onClick={() => setSection('notifications')}>See all →</button></header>{notifications.slice(0, 5).length ? notifications.slice(0, 5).map((item) => <article key={item.id}><span className={item.read_at ? 'manager-notification-dot read' : 'manager-notification-dot'}/><div><strong>{item.title}</strong><p>{item.message}</p><small>{item.created_at}</small></div></article>) : <p className="manager-empty">Manager notifications will appear here when a landlord escalates an issue or a student needs accommodation support.</p>}</section>
        </>}

        {section === 'students' && <>
          <div className="manager-section-title"><div><span className="eyebrow">STUDENT LOOKUP</span><h2>Find a student by registration number</h2><p>Only accommodation details needed to support the student are shown.</p></div></div>
          <form className="manager-search-form" onSubmit={searchStudent}><label htmlFor="manager-student-registration">Registration number</label><div><input id="manager-student-registration" value={registration} onChange={(event) => setRegistration(event.target.value)} placeholder="Enter all or part of a registration number" minLength={2} required/><button type="submit" disabled={studentLoading}>{studentLoading ? 'Searching…' : 'Search student'}</button></div></form>
          {studentResults.length ? <div className="manager-search-results">{studentResults.map((student, index) => { const move = String(student.latest_move || '').split('|'); return <article className="manager-record-card" key={`${student.firebase_uid}-${student.hostel_name || 'none'}-${index}`}><header><div><span className={`manager-record-status ${student.assignment_status === 'active' ? 'active' : ''}`}>{student.assignment_status === 'scheduled' ? `MOVE SCHEDULED · ${student.scheduled_start_date}` : student.assignment_status === 'active' ? 'ROOM ASSIGNED' : 'NO ACTIVE ROOM'}</span><h3>{student.full_name || 'Student'}</h3><p>{student.registration_number}</p></div><a href={`tel:${student.phone}`}>Call student</a></header><div className="manager-record-grid"><span><small>PHONE</small><strong>{student.phone || 'Not provided'}</strong></span><span><small>HOSTEL</small><strong>{student.hostel_name || 'Not assigned'}</strong></span><span><small>ROOM</small><strong>{student.room_number ? `${student.room_number} · ${student.room_type || 'Room'}` : 'Not assigned'}</strong></span><span><small>ROOMMATES</small><strong>{student.roommates || 'None listed'}</strong></span><span><small>RENT PAYMENT</small><strong>{statusLabel(student.latest_rent_status)}</strong></span><span><small>DEPOSIT PAYMENT</small><strong>{statusLabel(student.latest_deposit_status)}</strong></span>{student.hostel_area && <span><small>HOSTEL LOCATION</small><strong>{student.hostel_area}</strong></span>}{move.length > 1 && <span className="manager-student-move"><small>HOSTEL MOVE</small><strong>{move[0].replaceAll('_',' ')} · {move[1]} → {move[2]} · out {move[3]} · in {move[4]}</strong></span>}</div></article> })}</div> : !studentLoading && registration.length > 1 && <div className="manager-empty manager-search-empty">Search for a registration number to see matching student accommodation records.</div>}
        </>}

        {section === 'rooms' && <><div className="manager-section-title"><div><span className="eyebrow">ROOMING &amp; GROUPS</span><h2>Room assignments and roommate groups</h2><p>Active residents, scheduled moves, and group applications across verified hostels.</p></div><button type="button" onClick={() => void loadRooming()} disabled={roomingLoading}>{roomingLoading ? 'Refreshing…' : 'Refresh'}</button></div>{roomingLoading && !rooming ? <p className="manager-empty">Loading room records…</p> : <div className="manager-search-results">{(rooming?.assignments || []).map((room) => <article className="manager-record-card" key={`room-${room.id}`}><header><div><span className={`manager-record-status ${room.status === 'active' ? 'active' : ''}`}>{room.status === 'scheduled' ? `SCHEDULED · ${room.scheduled_start_date}` : 'ROOM ASSIGNED'}</span><h3>{room.student_name} · {room.registration_number}</h3><p>{room.hostel_name} · Room {room.room_number} · {room.room_type}</p></div></header><div className="manager-record-grid"><span><small>LANDLORD</small><strong>{room.student_phone || 'Student contact unavailable'}</strong></span><span><small>RENT PERIOD</small><strong>{money(room.rent_kes)} / {room.rent_period}</strong></span><span><small>DEPOSIT</small><strong>{money(room.deposit_kes)}</strong></span><span><small>ROOMMATES</small><strong>{room.roommates || 'None listed'}</strong></span></div></article>)}{(rooming?.pending_groups || []).map((group) => <article className="manager-record-card" key={`group-${group.id}`}><header><div><span className="manager-record-status">GROUP REQUEST · {group.status}</span><h3>{group.hostel_name} · {group.room_type} {group.requested_room_number}</h3><p>Organizer {group.organizer_name} · {group.organizer_registration}</p></div></header><p>{(group.group_members || []).map((member) => `${member.full_name} (${member.registration_number}) · ${member.status}`).join(' · ')}</p></article>)}{(rooming?.moves || []).map((move) => <article className="manager-record-card" key={`move-${move.id}`}><header><div><span className={`manager-record-status ${move.status === 'scheduled' ? 'active' : ''}`}>MOVE · {move.status.replaceAll('_',' ')}</span><h3>{move.student_name} · {move.registration_number}</h3><p>{move.current_hostel}, room {move.current_room} → {move.destination_hostel}, room {move.destination_room_number}</p></div></header><p>Move out {move.agreed_move_out_date || move.requested_move_out_date} · Move in {move.agreed_move_in_date || move.requested_move_in_date}</p></article>)}</div>}</>}

        {section === 'payments' && <><div className="manager-section-title"><div><span className="eyebrow">PAYMENT OVERSIGHT</span><h2>All rent and deposit records</h2><p>Pending, confirmed, and rejected reports remain visible to accommodation management.</p></div><button type="button" onClick={() => void loadPayments(1)} disabled={paymentLoading}>{paymentLoading ? 'Refreshing…' : 'Refresh'}</button></div><form className="manager-search-form" onSubmit={(event) => { event.preventDefault(); void loadPayments(1,paymentStatus,paymentQuery) }}><label>Find a student, hostel, or reference</label><div><input value={paymentQuery} onChange={(event) => setPaymentQuery(event.target.value)} placeholder="Name, registration number, hostel, or M-Pesa code"/><select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}><option value="all">All statuses</option><option value="reported">Pending</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option></select><button type="submit" disabled={paymentLoading}>Search records</button></div></form>{paymentRecords?.payments?.length ? <div className="manager-search-results">{paymentRecords.payments.map((payment) => <article className="manager-record-card" key={payment.id}><header><div><span className={`manager-record-status ${payment.status === 'confirmed' ? 'active' : ''}`}>{payment.status.toUpperCase()} · {payment.payment_type.toUpperCase()}</span><h3>{payment.student_name} · {payment.registration_number}</h3><p>{payment.hostel_name || 'Hostel'} · Room {payment.room_number || 'not recorded'} · {payment.period_label || 'Deposit'}</p></div><strong>{money(payment.amount_kes)}</strong></header><div className="manager-record-grid"><span><small>LANDLORD</small><strong>{payment.landlord_name || 'Landlord'}</strong></span><span><small>METHOD</small><strong>{payment.method?.toUpperCase()} {payment.reference ? `· ${payment.reference}` : ''}</strong></span><span><small>PAID</small><strong>{payment.paid_at}</strong></span><span><small>RECEIPT / RECORD</small><strong>{payment.receipt_number}</strong></span></div><button type="button" className="manager-mark-read" onClick={() => printHostelReceipt(payment)}>Print / save record</button></article>)}</div> : <div className="manager-empty">{paymentLoading ? 'Loading payment records…' : 'No payment records match this filter.'}</div>}{paymentRecords && <div className="manager-pagination"><span>Page {paymentPage} of {paymentRecords.pages} · {paymentRecords.total} records</span><button type="button" disabled={paymentLoading || paymentPage <= 1} onClick={() => void loadPayments(paymentPage - 1)}>Previous</button><button type="button" disabled={paymentLoading || paymentPage >= paymentRecords.pages} onClick={() => void loadPayments(paymentPage + 1)}>Next</button></div>}</>}

        {section === 'hostels' && <>
          <div className="manager-section-title"><div><span className="eyebrow">HOSTEL DIRECTORY</span><h2>Search verified hostels</h2><p>Look up a property by hostel name, area, or nearby landmark.</p></div></div>
          <form className="manager-search-form" onSubmit={searchHostels}><label htmlFor="manager-hostel-query">Hostel or location</label><div><input id="manager-hostel-query" value={hostelQuery} onChange={(event) => setHostelQuery(event.target.value)} placeholder="e.g. hostel name, Chuka town, landmark" minLength={2} required/><button type="submit" disabled={hostelLoading}>{hostelLoading ? 'Searching…' : 'Search hostels'}</button></div></form>
          {hostelResults.length ? <div className="manager-search-results">{hostelResults.map((hostel) => <article className="manager-record-card manager-hostel-record" key={hostel.id}><header><div><span className="manager-record-status active">VERIFIED LANDLORD</span><h3>{hostel.hostel_name}</h3><p>{hostel.area}{hostel.landmark ? ` · Near ${hostel.landmark}` : ''}</p></div>{hostel.location_url && <a href={hostel.location_url} target="_blank" rel="noopener noreferrer">Open map ↗</a>}</header><div className="manager-record-grid"><span><small>LANDLORD</small><strong>{hostel.landlord_name || 'Landlord'}</strong></span><span><small>LANDLORD PHONE</small><strong><a href={`tel:${hostel.landlord_phone}`}>{hostel.landlord_phone || 'Not provided'}</a></strong></span><span><small>ACTIVE STUDENTS</small><strong>{Number(hostel.current_students || 0)}</strong></span></div><div className="manager-room-types">{hostel.rooms?.length ? hostel.rooms.map((room, index) => <div key={`${room.type}-${index}`}><strong>{room.type || 'Room'}</strong><span>{Number(room.available_rooms || 0)} available / {Number(room.total_rooms || 0)} total</span><small>{money(room.rent_kes)} rent · {money(room.deposit_kes)} deposit</small></div>) : <p>No room types recorded.</p>}</div></article>)}</div> : !hostelLoading && hostelQuery.length > 1 && <div className="manager-empty manager-search-empty">No matching hostels yet. Try another name, area, or landmark.</div>}
        </>}

        {section === 'issues' && <>
          <div className="manager-section-title"><div><span className="eyebrow">STUDENT SUPPORT</span><h2>Escalated room issues</h2><p>These requests were escalated by landlords and still need manager follow-up.</p></div><span className="manager-issue-count">{issues.length} open</span></div>
          {issues.length ? <div className="manager-search-results">{issues.map((issue) => <article className="manager-record-card manager-issue-card" key={issue.id}><header><div><span className="manager-record-status escalated">ESCALATED · #{issue.id}</span><h3>{issue.category || 'Room issue'}</h3><p>{issue.hostel_name} · Room {issue.room_number || 'not recorded'}</p></div><span className="manager-issue-time">Updated {issue.updated_at || issue.created_at}</span></header><p className="manager-issue-description">{issue.description}</p><div className="manager-record-grid"><span><small>STUDENT</small><strong>{issue.student_name} · {issue.registration_number}</strong></span><span><small>STUDENT PHONE</small><strong><a href={`tel:${issue.student_phone}`}>{issue.student_phone || 'Not provided'}</a></strong></span><span><small>LANDLORD</small><strong>{issue.landlord_name || 'Landlord'} · {issue.landlord_phone || 'No phone'}</strong></span></div>{issue.landlord_response && <p className="manager-issue-response"><strong>Previous update:</strong> {issue.landlord_response}</p>}<label className="manager-issue-note">Manager update (optional)<textarea maxLength={1500} value={issueNotes[issue.id] || ''} onChange={(event) => setIssueNotes((current) => ({ ...current, [issue.id]: event.target.value }))} placeholder="Add the next step or resolution for the student and landlord."/></label><div className="manager-issue-actions"><button type="button" onClick={() => void updateIssue(issue, 'in_progress')} disabled={busy}>Mark in progress</button><button type="button" className="resolve" onClick={() => void updateIssue(issue, 'resolved')} disabled={busy}>Resolve issue</button></div></article>)}</div> : <div className="manager-empty"><span>✓</span><h3>No escalated issues</h3><p>Issues that landlords escalate for manager follow-up will appear here.</p></div>}
        </>}

        {section === 'notifications' && <>
          <div className="manager-section-title"><div><span className="eyebrow">MANAGER INBOX</span><h2>Accommodation notifications</h2><p>Escalations and follow-up updates for the hostels you oversee.</p></div>{unreadCount > 0 && <button className="manager-mark-read" type="button" onClick={() => void markNotificationsRead()} disabled={busy}>Mark all read</button>}</div>
          {notifications.length ? <div className="manager-notification-list">{notifications.map((item) => <article key={item.id} className={item.read_at ? 'read' : 'unread'}><span className="manager-notification-dot"/><div><strong>{item.title}</strong><p>{item.message}</p><small>{item.created_at}</small></div></article>)}</div> : <div className="manager-empty"><span>♧</span><h3>You’re all caught up</h3><p>New accommodation notifications will appear here.</p></div>}
        </>}
      </div>
    </div>
  </section>
}
