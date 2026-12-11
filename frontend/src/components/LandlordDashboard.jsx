import { useMemo, useState } from 'react'
import { printHostelReceipt } from '../lib/hostelReceipt'
import './LandlordDashboard.css'

const sections = [
  { id: 'overview', label: 'Overview', icon: '▦' },
  { id: 'requests', label: 'Applications & bookings', icon: '▤' },
  { id: 'moves', label: 'Hostel moves', icon: '⇄' },
  { id: 'rooms', label: 'Rooms & students', icon: '⌂' },
  { id: 'payments', label: 'Rent & deposits', icon: 'KSh' },
  { id: 'issues', label: 'Room issues', icon: '⚒' },
  { id: 'notifications', label: 'Notifications', icon: '♧' },
]

function kes(value) {
  return `KSh ${Number(value || 0).toLocaleString()}`
}

function ActionMessage({ error, notice }) {
  if (error) return <p className="landlord-dashboard-message error" role="alert">{error}</p>
  if (notice) return <p className="landlord-dashboard-message success" role="status">{notice}</p>
  return null
}

export default function LandlordDashboard({ hostels, data, loading, error, notice, onRefresh, onAction, busy }) {
  const [section, setSection] = useState('overview')
  const [roomNumber, setRoomNumber] = useState({})
  const [paymentDraft, setPaymentDraft] = useState({})
  const [issueDraft, setIssueDraft] = useState({})
  const [moveDates, setMoveDates] = useState({})

  const stats = useMemo(() => {
    const roomTypes = hostels.flatMap((hostel) => hostel.rooms || [])
    const bookings = data?.bookings || []
    const assignments = data?.assignments || []
    const payments = data?.payments || []
    const issues = data?.issues || []
    return {
      hostels: hostels.length,
      rooms: roomTypes.reduce((sum, room) => sum + Number(room.total_rooms || 0), 0),
      available: roomTypes.reduce((sum, room) => sum + Number(room.available_rooms || 0), 0),
      students: assignments.filter((assignment) => assignment.status === 'active').length,
      requests: bookings.filter((booking) => booking.status === 'pending').length,
      reported: payments.filter((payment) => payment.status === 'reported').length,
      issues: issues.filter((issue) => ['open', 'in_progress', 'escalated'].includes(issue.status)).length,
    }
  }, [data, hostels])

  async function decide(booking, decision) {
    const assignedRoom = String(roomNumber[booking.id] || '').trim()
    if (decision === 'approved' && !assignedRoom) return
    await onAction({ action: 'decide_booking', booking_id: booking.id, decision, room_number: assignedRoom })
  }

  async function recordPayment(assignment) {
    const draft = paymentDraft[assignment.id] || {}
    await onAction({
      action: 'record_payment',
      assignment_id: assignment.id,
      payment_type: draft.payment_type || 'rent',
      amount_kes: draft.amount_kes || assignment.rent_kes,
      method: draft.method || 'mpesa',
      reference: draft.reference || '',
      paid_at: draft.paid_at || new Date().toISOString().slice(0, 10),
    })
  }

  async function updateIssue(issue) {
    const draft = issueDraft[issue.id] || {}
    await onAction({ action: 'update_issue', issue_id: issue.id, status: draft.status || issue.status, landlord_response: draft.response ?? issue.landlord_response ?? '' })
  }

  async function endAssignment(assignment) {
    const reason = window.prompt(`Enter the move-out or room-transfer reason for ${assignment.student_name}:`)
    if (reason === null || !reason.trim()) return
    await onAction({ action: 'end_assignment', assignment_id: assignment.id, reason: reason.trim() })
  }

  const requests = data?.bookings || []
  const assignments = data?.assignments || []
  const payments = data?.payments || []
  const issues = data?.issues || []
  const moves = data?.moves || []
  const notifications = data?.notifications || []
  function roomChoices(booking) {
    const hostel = hostels.find((item) => String(item.id) === String(booking.hostel_id))
    const roomType = hostel?.rooms?.find((room) => String(room.type).toLowerCase() === String(booking.room_type).toLowerCase())
    if (!Array.isArray(roomType?.identifiers) || !roomType.identifiers.length) return null
    const capacity = Math.max(1, Number(roomType.sharing_capacity || 1))
    const groupSize = Math.max(1, (booking.group_members || []).length)
    return roomType.identifiers.map((identifier) => {
      const occupants = assignments.filter((assignment) => assignment.status === 'active' && String(assignment.hostel_id) === String(booking.hostel_id) && String(assignment.room_type).toLowerCase() === String(booking.room_type).toLowerCase() && String(assignment.room_number).toLowerCase() === String(identifier).toLowerCase()).length
      return { identifier, spaces: Math.max(0, capacity - occupants), occupants }
    }).filter((room) => room.spaces >= groupSize && (!booking.requested_room_number || room.identifier.toLowerCase() === String(booking.requested_room_number).toLowerCase()))
  }

  return <section className="landlord-dashboard" aria-label="Landlord accommodation dashboard">
    <header className="landlord-dashboard-heading">
      <div><span className="landlord-dashboard-eyebrow">PROPERTY MANAGEMENT</span><h2>Your accommodation dashboard</h2><p>Track student requests, room assignments, payment records, and maintenance issues.</p></div>
      <div className="landlord-dashboard-heading-actions"><span className="landlord-dashboard-live"><i/> Live records</span><button type="button" className="outline-button" onClick={onRefresh} disabled={loading || busy}>{loading ? 'Refreshing…' : 'Refresh'}</button></div>
    </header>
    <ActionMessage error={error} notice={notice}/>

    <div className="landlord-dashboard-stats">
      <article><span className="landlord-dashboard-stat-icon green">⌂</span><div><small>Hostel listings</small><strong>{stats.hostels}</strong></div></article>
      <article><span className="landlord-dashboard-stat-icon blue">▤</span><div><small>Total rooms</small><strong>{stats.rooms}</strong></div></article>
      <article><span className="landlord-dashboard-stat-icon mint">✓</span><div><small>Available rooms</small><strong>{stats.available}</strong></div></article>
      <article><span className="landlord-dashboard-stat-icon violet">♙</span><div><small>Current students</small><strong>{stats.students}</strong></div></article>
      <article className={stats.requests ? 'attention' : ''}><span className="landlord-dashboard-stat-icon amber">▤</span><div><small>New requests</small><strong>{stats.requests}</strong></div></article>
      <article className={stats.reported ? 'attention' : ''}><span className="landlord-dashboard-stat-icon blue">KSh</span><div><small>Payments to confirm</small><strong>{stats.reported}</strong></div></article>
      <article className={stats.issues ? 'attention' : ''}><span className="landlord-dashboard-stat-icon coral">⚒</span><div><small>Open room issues</small><strong>{stats.issues}</strong></div></article>
    </div>

    <div className="landlord-dashboard-layout">
      <nav className="landlord-dashboard-nav" aria-label="Landlord dashboard sections">
        {sections.map((item) => <button type="button" key={item.id} className={section === item.id ? 'selected' : ''} onClick={() => setSection(item.id)} aria-current={section === item.id ? 'page' : undefined}><span>{item.icon}</span>{item.label}{item.id === 'requests' && stats.requests > 0 && <b>{stats.requests}</b>}{item.id === 'moves' && moves.filter((move) => ['pending_current','pending_destination'].includes(move.status)).length > 0 && <b>{moves.filter((move) => ['pending_current','pending_destination'].includes(move.status)).length}</b>}{item.id === 'issues' && stats.issues > 0 && <b>{stats.issues}</b>}{item.id === 'notifications' && notifications.filter((notification) => !notification.read_at).length > 0 && <b>{notifications.filter((notification) => !notification.read_at).length}</b>}</button>)}
      </nav>

      <div className="landlord-dashboard-content" aria-live="polite">
        {loading && !data ? <div className="landlord-dashboard-empty"><span>⌕</span><h3>Loading your records</h3><p>Connecting your hostels to student activity.</p></div> : !data && error ? <div className="landlord-dashboard-empty"><span>!</span><h3>Dashboard data is unavailable</h3><p>{error}</p><button type="button" className="outline-button" onClick={onRefresh}>Try again</button></div> : null}

        {data && section === 'overview' && <div className="landlord-dashboard-overview">
          <div className="landlord-dashboard-section-title"><div><span>QUICK VIEW</span><h3>Today at your properties</h3></div><span>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
          <div className="landlord-dashboard-overview-grid">
            <button type="button" onClick={() => setSection('requests')}><span className="landlord-overview-icon amber">▤</span><strong>{stats.requests ? `${stats.requests} requests need a response` : 'No requests waiting'}</strong><small>Review applications, arrange a viewing, and assign a room number.</small><b>{stats.requests ? 'Open requests →' : 'View all requests →'}</b></button>
            <button type="button" onClick={() => setSection('payments')}><span className="landlord-overview-icon blue">KSh</span><strong>{stats.reported ? `${stats.reported} payments awaiting confirmation` : 'Payments are up to date'}</strong><small>Review student reports and record rent or deposits received.</small><b>{stats.reported ? 'Confirm payments →' : 'Open payment records →'}</b></button>
            <button type="button" onClick={() => setSection('issues')}><span className="landlord-overview-icon coral">⚒</span><strong>{stats.issues ? `${stats.issues} unresolved room issues` : 'No open room issues'}</strong><small>Track maintenance progress and send updates to students.</small><b>{stats.issues ? 'Review issues →' : 'View issue history →'}</b></button>
          </div>
          <div className="landlord-dashboard-recent"><div className="landlord-dashboard-section-title"><div><span>RECENT ACTIVITY</span><h3>Latest notifications</h3></div><button type="button" onClick={() => setSection('notifications')}>See all →</button></div>{notifications.length ? notifications.slice(0, 5).map((item) => <article key={item.id} className={!item.read_at ? 'unread' : ''}><span className="landlord-notification-dot"/><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(`${item.created_at}Z`).toLocaleString()}</small></div></article>) : <p className="landlord-dashboard-muted">New student requests and updates will appear here.</p>}</div>
        </div>}

        {data && section === 'requests' && <div className="landlord-dashboard-list-section"><div className="landlord-dashboard-section-title"><div><span>STUDENT ACTIVITY</span><h3>Applications &amp; bookings</h3></div><span>{requests.length} total</span></div>{requests.length ? requests.map((booking) => { const choices = booking.status === 'pending' ? roomChoices(booking) : null; const groupPending = (booking.group_members || []).some((member) => member.status === 'invited'); return <article className="landlord-record-card landlord-booking-card" key={booking.id}><div className="landlord-record-main"><span className={`landlord-record-status ${booking.status}`}>{booking.status.replaceAll('_', ' ')}</span><h4>{booking.student_name}</h4><p>{booking.registration_number || 'Student'} · {booking.course || 'Chuka Comrades'} · {booking.hostel_name}</p><div className="landlord-record-details"><span><small>REQUESTED ROOM</small><b>{booking.room_type} · {booking.requested_room_number || 'Legacy request'}</b></span><span><small>STUDENT PHONE</small><b>{booking.student_phone || 'Not provided'}</b></span><span><small>RECEIVED</small><b>{new Date(`${booking.created_at}Z`).toLocaleString()}</b></span></div>{(booking.group_members || []).length > 1 && <div className="landlord-request-group"><strong>Room group · {(booking.group_members || []).length} students</strong>{booking.group_members.map((member) => <span key={member.student_uid}>{member.full_name} · {member.registration_number} · {member.status}</span>)}</div>}{groupPending && <small className="landlord-no-room-choice">Waiting for every roommate to accept.</small>}{booking.message && <blockquote>{booking.message}</blockquote>}{booking.assigned_room_number && <p className="landlord-assigned-label">Assigned room {booking.assigned_room_number}</p>}</div>{booking.status === 'pending' && <div className="landlord-record-actions"><label>Assign requested room{choices ? <select required value={roomNumber[booking.id] || booking.requested_room_number || ''} onChange={(event) => setRoomNumber((current) => ({ ...current, [booking.id]: event.target.value }))}><option value="">Choose requested room</option>{choices.map(({ identifier, spaces }) => <option value={identifier} key={identifier}>{identifier} · {spaces} space{spaces === 1 ? '' : 's'} open</option>)}</select> : <input maxLength="40" value={roomNumber[booking.id] || ''} onChange={(event) => setRoomNumber((current) => ({ ...current, [booking.id]: event.target.value }))} placeholder="e.g. A-12"/>}</label>{choices?.length === 0 && <small className="landlord-no-room-choice">The requested room no longer has enough open spaces.</small>}<div><button type="button" className="outline-button" disabled={busy} onClick={() => void decide(booking, 'declined')}>Decline</button><button type="button" className="primary-button" disabled={busy || groupPending || !roomNumber[booking.id]?.trim() || (choices && !choices.some((room) => room.identifier.toLowerCase() === String(roomNumber[booking.id]).toLowerCase()))} onClick={() => void decide(booking, 'approved')}>Approve &amp; assign</button></div></div>}</article> }) : <div className="landlord-dashboard-empty"><span>▤</span><h3>No student requests yet</h3><p>New applications and room bookings will appear here. Assign a room number when you approve a request.</p></div>}</div>}

        {data && section === 'moves' && <div className="landlord-dashboard-list-section"><div className="landlord-dashboard-section-title"><div><span>ROOM TRANSFERS</span><h3>Student move requests</h3></div><span>{moves.length} records</span></div>{moves.length ? moves.map((move) => { const stage = move.status === 'pending_current' && move.current_landlord_uid === data.landlord_uid ? 'current' : move.status === 'pending_destination' && move.destination_landlord_uid === data.landlord_uid ? 'destination' : ''; const dateValue = moveDates[move.id] ?? (stage === 'current' ? move.requested_move_out_date : move.agreed_move_in_date || move.requested_move_in_date); return <article className="landlord-record-card landlord-move-card" key={move.id}><div className="landlord-record-main"><span className={`landlord-record-status ${move.status}`}>{move.status.replaceAll('_',' ')}</span><h4>{move.student_name} · {move.registration_number}</h4><p>{move.current_hostel}, room {move.current_room} → {move.destination_hostel}, room {move.destination_room_number}</p><div className="landlord-record-details"><span><small>MOVE OUT</small><b>{move.agreed_move_out_date || move.requested_move_out_date}</b></span><span><small>MOVE IN</small><b>{move.agreed_move_in_date || move.requested_move_in_date}</b></span><span><small>STUDENT PHONE</small><b>{move.student_phone || 'Not provided'}</b></span></div>{move.reason && <blockquote>{move.reason}</blockquote>}{move.response_note && <small>{move.response_note}</small>}</div>{stage && <div className="landlord-record-actions"><label>{stage === 'current' ? 'Agreed room release date' : 'Confirmed move-in date'}<input type="date" min={stage === 'current' ? new Date().toISOString().slice(0,10) : (move.agreed_move_out_date || move.requested_move_out_date)} value={dateValue} onChange={(event) => setMoveDates((items) => ({ ...items, [move.id]: event.target.value }))}/></label><div><button type="button" className="outline-button" disabled={busy} onClick={() => void onAction({ action: 'review_move', move_id: move.id, stage, decision: 'declined', note: 'Please discuss another date or room with the student.' })}>Decline</button><button type="button" className="primary-button" disabled={busy} onClick={() => void onAction({ action: 'review_move', move_id: move.id, stage, decision: 'approved', date: dateValue })}>{stage === 'current' ? 'Agree release date' : 'Approve & schedule move'}</button></div></div>}</article> }) : <div className="landlord-dashboard-empty"><span>⇄</span><h3>No hostel move requests</h3><p>The current landlord agrees the release date first. The destination landlord then reviews the selected room and move-in date.</p></div>}</div>}

        {data && section === 'rooms' && <div className="landlord-dashboard-list-section"><div className="landlord-dashboard-section-title"><div><span>OCCUPANCY</span><h3>Rooms &amp; assigned students</h3></div><span>{assignments.filter((assignment) => assignment.status === 'active').length} active</span></div>{assignments.length ? assignments.map((assignment) => {
          const roommates = assignments.filter((other) => other.status === 'active' && other.hostel_id === assignment.hostel_id && other.room_number === assignment.room_number && other.id !== assignment.id)
          return <article className="landlord-record-card landlord-occupant-card" key={assignment.id}><div className="landlord-room-number">{assignment.room_number}</div><div className="landlord-record-main"><span className={`landlord-record-status ${assignment.status}`}>{assignment.status}</span><h4>{assignment.student_name}</h4><p>{assignment.registration_number || 'Student'} · {assignment.course || 'Chuka Comrades'}</p><div className="landlord-record-details"><span><small>PROPERTY</small><b>{assignment.hostel_name}</b></span><span><small>ROOM TYPE</small><b>{assignment.room_type}</b></span><span><small>MONTHLY / PERIOD RENT</small><b>{kes(assignment.rent_kes)}</b></span><span><small>ROOM DEPOSIT</small><b>{kes(assignment.deposit_kes)}</b></span></div>{roommates.length > 0 && <p className="landlord-roommate-line">Sharing with: {roommates.map((person) => person.student_name).join(', ')}</p>}{assignment.status === 'active' && <button type="button" className="outline-button landlord-end-assignment" disabled={busy} onClick={() => void endAssignment(assignment)}>End assignment / move out</button>}{assignment.end_reason && <small>Ended: {assignment.end_reason}</small>}</div></article>
        }) : <div className="landlord-dashboard-empty"><span>⌂</span><h3>No room assignments yet</h3><p>When you approve a student application, their assigned room and any roommates will appear here.</p></div>}</div>}

        {data && section === 'payments' && <div className="landlord-dashboard-list-section"><div className="landlord-dashboard-section-title"><div><span>PAYMENT RECORDS</span><h3>Rent &amp; deposits</h3></div><span>{payments.length} records · {stats.reported} reported</span></div>{assignments.filter((assignment) => assignment.status === 'active').map((assignment) => {
          const draft = paymentDraft[assignment.id] || {}
          return <article className="landlord-record-card landlord-payment-entry" key={assignment.id}><div className="landlord-record-main"><h4>{assignment.student_name} <span>· Room {assignment.room_number}</span></h4><p>{assignment.hostel_name} · {assignment.registration_number || 'Student'}</p><div className="landlord-record-details"><span><small>ROOM DEPOSIT DUE</small><b>{kes(assignment.deposit_kes)}</b></span><span><small>RENT DUE EACH PERIOD</small><b>{kes(assignment.rent_kes)}</b></span></div></div><div className="landlord-payment-form"><label>Payment<select value={draft.payment_type || 'rent'} onChange={(event) => setPaymentDraft((current) => ({ ...current, [assignment.id]: { ...current[assignment.id], payment_type: event.target.value, amount_kes: event.target.value === 'deposit' ? assignment.deposit_kes : assignment.rent_kes } }))}><option value="rent">Rent</option><option value="deposit">Deposit</option></select></label><label>Amount (KSh)<input type="number" min="1" value={draft.amount_kes ?? assignment.rent_kes} onChange={(event) => setPaymentDraft((current) => ({ ...current, [assignment.id]: { ...current[assignment.id], amount_kes: event.target.value } }))}/></label><label>Method<select value={draft.method || 'mpesa'} onChange={(event) => setPaymentDraft((current) => ({ ...current, [assignment.id]: { ...current[assignment.id], method: event.target.value } }))}><option value="mpesa">M-Pesa</option><option value="cash">Cash</option></select></label><label>{(draft.method || 'mpesa') === 'mpesa' ? 'M-Pesa transaction code' : 'Reference (optional)'}<input required={(draft.method || 'mpesa') === 'mpesa'} maxLength="100" value={draft.reference || ''} onChange={(event) => setPaymentDraft((current) => ({ ...current, [assignment.id]: { ...current[assignment.id], reference: event.target.value } }))} placeholder="e.g. QWE123ABC"/></label><button type="button" className="primary-button" disabled={busy} onClick={() => void recordPayment(assignment)}>Record payment</button></div></article>
        })}{payments.length > 0 && <div className="landlord-payment-ledger"><h4>Payment ledger · deposits and rent shown as separate record types</h4>{payments.map((payment) => <article key={payment.id}><span><strong>{payment.student_name}</strong><small>{payment.hostel_name} · Room {payment.room_number} · {payment.payment_type === 'deposit' ? 'Deposit' : `Rent · ${payment.period_label || 'period'}`} · {new Date(`${payment.paid_at}Z`).toLocaleDateString()}</small></span><span><b>{kes(payment.amount_kes)}</b><small>{payment.method.toUpperCase()}{payment.reference ? ` · ${payment.reference}` : ''}</small></span><span className={`landlord-record-status ${payment.status}`}>{payment.status}</span><button type="button" className="outline-button" onClick={() => printHostelReceipt(payment)}>Print / save</button>{payment.status === 'reported' && <span className="landlord-payment-review-actions"><button type="button" className="primary-button" disabled={busy} onClick={() => void onAction({ action: 'review_payment', payment_id: payment.id, decision: 'confirmed' })}>Confirm</button><button type="button" className="outline-button" disabled={busy} onClick={() => void onAction({ action: 'review_payment', payment_id: payment.id, decision: 'rejected' })}>Reject</button></span>}</article>)}</div>}{assignments.length === 0 && <div className="landlord-dashboard-empty"><span>KSh</span><h3>No student payment records</h3><p>Record a payment from a student’s room assignment. Deposit values come from each room type.</p></div>}</div>}

        {data && section === 'issues' && <div className="landlord-dashboard-list-section"><div className="landlord-dashboard-section-title"><div><span>MAINTENANCE</span><h3>Room issues</h3></div><span>{stats.issues} open · {issues.length} total</span></div>{issues.length ? issues.map((issue) => { const draft = issueDraft[issue.id] || {}; return <article className="landlord-record-card landlord-issue-card" key={issue.id}><div className="landlord-issue-icon">⚒</div><div className="landlord-record-main"><span className={`landlord-record-status ${issue.status}`}>{issue.status.replaceAll('_', ' ')}</span><h4>{issue.category} · Room {issue.room_number}</h4><p>{issue.student_name} · {issue.hostel_name} · {issue.registration_number || 'Student'}</p><blockquote>{issue.description}</blockquote><div className="landlord-issue-update"><label>Status<select value={draft.status ?? issue.status} onChange={(event) => setIssueDraft((current) => ({ ...current, [issue.id]: { ...current[issue.id], status: event.target.value } }))}><option value="open">Open</option><option value="in_progress">In progress</option><option value="escalated">Escalated to Accommodation Manager</option><option value="resolved">Resolved</option></select></label><label>Update for student<textarea maxLength="1500" rows="2" value={draft.response ?? issue.landlord_response ?? ''} onChange={(event) => setIssueDraft((current) => ({ ...current, [issue.id]: { ...current[issue.id], response: event.target.value } }))} placeholder="Describe the action or resolution"/></label><button type="button" className="outline-button" disabled={busy} onClick={() => void updateIssue(issue)}>Save issue update</button></div></div></article> }) : <div className="landlord-dashboard-empty"><span>⚒</span><h3>No room issues reported</h3><p>Student maintenance reports will appear here with their room number and follow-up status.</p></div>}</div>}

        {data && section === 'notifications' && <div className="landlord-dashboard-list-section"><div className="landlord-dashboard-section-title"><div><span>ACTIVITY</span><h3>Notifications</h3></div><button className="outline-button" type="button" disabled={busy || !notifications.some((item) => !item.read_at)} onClick={() => void onAction({ action: 'read_notifications' })}>Mark all as read</button></div>{notifications.length ? notifications.map((item) => <article className={`landlord-notification-row${item.read_at ? '' : ' unread'}`} key={item.id}><span className={`landlord-notification-icon ${item.notification_type}`}>{item.notification_type === 'issue' ? '⚒' : item.notification_type === 'payment' ? 'KSh' : '⌂'}</span><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(`${item.created_at}Z`).toLocaleString()}</small></div>{!item.read_at && <button type="button" className="student-save-link" disabled={busy} onClick={() => void onAction({ action: 'read_notifications', notification_id: item.id })}>Mark read</button>}</article>) : <div className="landlord-dashboard-empty"><span>♧</span><h3>All caught up</h3><p>New applications, payment reports, and room issues will appear here.</p></div>}</div>}
      </div>
    </div>
  </section>
}
