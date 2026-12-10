import { useEffect, useMemo, useState } from 'react'
import './AccommodationManagerDashboard.css'

const sections = [
  { id: 'overview', label: 'Overview', icon: '▦' },
  { id: 'students', label: 'Find a student', icon: '⌕' },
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

  async function refreshDashboard() {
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
  }

  useEffect(() => { void refreshDashboard() }, [])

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
  const unreadCount = useMemo(() => notifications.filter((item) => !item.read_at).length, [notifications])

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
        {sections.map((item) => <button type="button" key={item.id} className={section === item.id ? 'selected' : ''} onClick={() => { setSection(item.id); setError(''); setNotice('') }} aria-current={section === item.id ? 'page' : undefined}><span>{item.icon}</span>{item.label}{item.id === 'issues' && issues.length > 0 && <b>{issues.length}</b>}{item.id === 'notifications' && unreadCount > 0 && <b>{unreadCount}</b>}</button>)}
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
          {studentResults.length ? <div className="manager-search-results">{studentResults.map((student, index) => <article className="manager-record-card" key={`${student.firebase_uid}-${student.hostel_name || 'none'}-${index}`}><header><div><span className={`manager-record-status ${student.assignment_status === 'active' ? 'active' : ''}`}>{student.assignment_status === 'active' ? 'ROOM ASSIGNED' : 'NO ACTIVE ROOM'}</span><h3>{student.full_name || 'Student'}</h3><p>{student.registration_number}</p></div><a href={`tel:${student.phone}`}>Call student</a></header><div className="manager-record-grid"><span><small>PHONE</small><strong>{student.phone || 'Not provided'}</strong></span><span><small>HOSTEL</small><strong>{student.hostel_name || 'Not assigned'}</strong></span><span><small>ROOM</small><strong>{student.room_number ? `${student.room_number} · ${student.room_type || 'Room'}` : 'Not assigned'}</strong></span><span><small>ROOMMATES</small><strong>{student.roommates || 'None listed'}</strong></span><span><small>RENT PAYMENT</small><strong>{statusLabel(student.latest_rent_status)}</strong></span><span><small>DEPOSIT PAYMENT</small><strong>{statusLabel(student.latest_deposit_status)}</strong></span>{student.hostel_area && <span><small>HOSTEL LOCATION</small><strong>{student.hostel_area}</strong></span>}</div></article>)}</div> : !studentLoading && registration.length > 1 && <div className="manager-empty manager-search-empty">Search for a registration number to see matching student accommodation records.</div>}
        </>}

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
