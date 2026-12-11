import { useCallback, useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { apiEndpoint } from '../lib/apiConfig'
import { printHostelReceipt } from '../lib/hostelReceipt'
import './StudentAccommodationPanel.css'

const API_URL = apiEndpoint(import.meta.env.VITE_LANDLORD_MANAGEMENT_API_URL, 'hostel_management.php')

async function request(method = 'GET', payload = null) {
  const user = auth.currentUser
  const token = await user?.getIdToken()
  if (!token) throw new Error('Sign in to access your accommodation records.')
  const response = await fetch(`${API_URL}${method === 'GET' ? '?student=1' : ''}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(payload ? { 'Content-Type': 'application/json' } : {}) },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'Accommodation records could not be loaded.')
  return result
}

const kes = (value) => `KSh ${Number(value || 0).toLocaleString()}`

export default function StudentAccommodationPanel({ hostels = [] }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [issueAssignment, setIssueAssignment] = useState('')
  const [issueCategory, setIssueCategory] = useState('Plumbing')
  const [issueDescription, setIssueDescription] = useState('')
  const [issueDestination, setIssueDestination] = useState('landlord')
  const [issueHostel, setIssueHostel] = useState('')
  const [paymentAssignment, setPaymentAssignment] = useState('')
  const [paymentType, setPaymentType] = useState('rent')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('mpesa')
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentNote, setPaymentNote] = useState('')
  const [moveDraft, setMoveDraft] = useState({ assignment_id: '', hostel_id: '', room_type: '', room_number: '', move_out: '', move_in: '', reason: '' })

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setData(await request('GET')) }
    catch (loadError) { setError(loadError.message || 'Accommodation records could not be loaded.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer) }, [load])

  async function submit(payload) {
    setBusy(true); setError(''); setNotice('')
    try { const result = await request('POST', payload); setNotice(result.message || 'Your request has been sent.'); await load(); return true }
    catch (submitError) { setError(submitError.message || 'Your request could not be sent.'); return false }
    finally { setBusy(false) }
  }

  async function sendIssue(event) {
    event.preventDefault()
    const payload = issueDestination === 'manager'
      ? { action: 'report_manager_issue', assignment_id: issueAssignment || null, hostel_id: issueHostel || null, category: issueCategory, description: issueDescription }
      : { action: 'report_issue', assignment_id: issueAssignment, category: issueCategory, description: issueDescription }
    const sent = await submit(payload)
    if (sent) { setIssueDescription(''); setIssueAssignment(''); setIssueHostel('') }
  }

  async function sendPayment(event) {
    event.preventDefault()
    const sent = await submit({ action: 'report_payment', assignment_id: paymentAssignment, payment_type: paymentType, amount_kes: paymentAmount, method: paymentMethod, reference: paymentReference, payment_note: paymentNote })
    if (sent) { setPaymentAmount(''); setPaymentReference(''); setPaymentNote('') }
  }

  async function respondToRoommateInvite(invitation, response) {
    await submit({ action: 'respond_roommate_invite', booking_id: invitation.booking_id, response })
  }

  const assignments = data?.assignments || []
  const activeAssignments = assignments.filter((item) => item.status === 'active')
  const payments = data?.payments || []
  const selectedPaymentRoom = activeAssignments.find((item) => String(item.id) === String(paymentAssignment))
  const paidFor = (assignment, type, periodKey = null) => payments.filter((item) => String(item.assignment_id) === String(assignment.id) && item.payment_type === type && item.status === 'confirmed' && (periodKey === null || item.period_key === periodKey)).reduce((sum, item) => sum + Number(item.amount_kes || 0), 0)
  const pendingFor = (assignment, type, periodKey = null) => payments.filter((item) => String(item.assignment_id) === String(assignment.id) && item.payment_type === type && item.status === 'reported' && (periodKey === null || item.period_key === periodKey)).reduce((sum, item) => sum + Number(item.amount_kes || 0), 0)
  const issueRoute = activeAssignments.length ? issueDestination : 'manager'
  const destinationHostel = hostels.find((item) => String(item.id) === String(moveDraft.hostel_id))
  const destinationRoom = destinationHostel?.rooms?.find((item) => String(item.type) === String(moveDraft.room_type))

  async function requestMove(event) {
    event.preventDefault()
    const sent = await submit({ action: 'request_move', current_assignment_id: moveDraft.assignment_id, destination_hostel_id: moveDraft.hostel_id, destination_room_type: moveDraft.room_type, destination_room_number: moveDraft.room_number, requested_move_out_date: moveDraft.move_out, requested_move_in_date: moveDraft.move_in, reason: moveDraft.reason })
    if (sent) setMoveDraft({ assignment_id: '', hostel_id: '', room_type: '', room_number: '', move_out: '', move_in: '', reason: '' })
  }

  return <section className="student-accommodation-panel">
    <header><div><span className="eyebrow">YOUR ACCOMMODATION</span><h2>Room, payments &amp; support</h2><p>See your room assignment, track payment records, and contact your landlord about room issues.</p></div><button className="outline-button" type="button" disabled={loading} onClick={() => void load()}>{loading ? 'Refreshing…' : 'Refresh'}</button></header>
    {error && <p className="student-accommodation-message error" role="alert">{error}</p>}{notice && <p className="student-accommodation-message success" role="status">{notice}</p>}
    {loading && !data ? <p className="student-accommodation-empty">Loading your accommodation…</p> : data && <>
      <div className="student-accommodation-grid">
        {assignments.length ? assignments.map((assignment) => {
          const depositPaid = paidFor(assignment, 'deposit')
          const rentPaid = paidFor(assignment, 'rent', assignment.current_period_key)
          return <article className="student-room-assignment" key={assignment.id}><div><span className={`student-accommodation-status ${assignment.status}`}>{assignment.status}</span><h3>{assignment.hostel_name}</h3><p>{assignment.area} · {assignment.landmark}</p></div><div className="student-room-number-card"><small>ROOM NUMBER</small><strong>{assignment.room_number}</strong></div><div className="student-room-costs"><span><small>ROOM TYPE</small><b>{assignment.room_type}</b></span><span><small>RENT · {assignment.current_period_label || (assignment.rent_period === 'semester' ? 'Per semester' : 'Monthly')}</small><b>{kes(assignment.rent_kes)}</b></span><span><small>DEPOSIT</small><b>{kes(assignment.deposit_kes)}</b></span></div><div className="student-payment-progress"><span><small>DEPOSIT BALANCE</small><b>{kes(Math.max(0, Number(assignment.deposit_kes || 0) - depositPaid))}</b><small>{kes(depositPaid)} confirmed · {kes(pendingFor(assignment, 'deposit'))} awaiting review</small></span><span><small>RENT BALANCE · {assignment.current_period_label || 'Current period'}</small><b>{kes(Math.max(0, Number(assignment.rent_kes || 0) - rentPaid))}</b><small>{kes(rentPaid)} confirmed · {kes(pendingFor(assignment, 'rent', assignment.current_period_key))} awaiting review{assignment.rent_due_date ? ` · due ${assignment.rent_due_date}` : ''}</small></span></div>{assignment.roommates && <p className="student-roommates"><strong>Roommates:</strong> {assignment.roommates}</p>}</article>
        }) : <div className="student-accommodation-empty"><span>⌂</span><h3>No room assigned yet</h3><p>Submit a request from a hostel listing. Once your landlord confirms a room, the room number will appear here.</p></div>}
      </div>

      {(data.group_invitations || []).length > 0 && <section className="student-roommate-invitations"><h3>Roommate invitations</h3><p>Accepting confirms you want to join the request. The landlord still has to approve and assign the room.</p>{data.group_invitations.map((invite) => <article key={invite.booking_id}><div><strong>{invite.organizer_name} invited you to share room {invite.requested_room_number}</strong><small>{invite.hostel_name} · {invite.room_type}</small></div><div><button type="button" className="outline-button" disabled={busy} onClick={() => void respondToRoommateInvite(invite, 'declined')}>Decline</button><button type="button" className="primary-button" disabled={busy} onClick={() => void respondToRoommateInvite(invite, 'accepted')}>Accept invite</button></div></article>)}</section>}

      {(data.group_requests || []).length > 0 && <section className="student-roommate-invitations"><h3>Roommate request status</h3><p>Each invited student’s response stays visible here until the landlord completes the request.</p>{data.group_requests.map((group) => <article key={`group-${group.id}`}><div><strong>{group.is_organizer ? 'Your room request' : `${group.organizer_name}’s room request`} · {group.hostel_name}</strong><small>{group.room_type} · Room {group.assigned_room_number || group.requested_room_number || 'to be assigned'} · {group.status.replaceAll('_', ' ')}</small><div className="student-roommate-status-list">{(group.group_members || []).map((member) => <span key={member.student_uid}>{member.full_name}: {member.status}</span>)}</div></div><span className={`student-accommodation-status ${group.member_status}`}>{group.member_status === 'accepted' ? 'in group' : group.member_status}</span></article>)}</section>}

      {activeAssignments.length > 0 && <form className="student-accommodation-form student-move-form" onSubmit={requestMove}><h3>Plan a move to another hostel</h3><p>Your current landlord agrees the release date first. Then the destination landlord reviews the selected room. Your current room stays occupied until the agreed date.</p><label>Current room<select required value={moveDraft.assignment_id} onChange={(event) => setMoveDraft((d) => ({ ...d, assignment_id: event.target.value }))}><option value="">Choose your current room</option>{activeAssignments.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · Room {item.room_number}</option>)}</select></label><label>Next hostel<select required value={moveDraft.hostel_id} onChange={(event) => setMoveDraft((d) => ({ ...d, hostel_id: event.target.value, room_type: '', room_number: '' }))}><option value="">Choose a published hostel</option>{hostels.filter((item) => activeAssignments.every((active) => String(active.hostel_id) !== String(item.id))).map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · {item.area}</option>)}</select></label>{destinationHostel && <><label>Room type<select required value={moveDraft.room_type} onChange={(event) => setMoveDraft((d) => ({ ...d, room_type: event.target.value, room_number: '' }))}><option value="">Choose a room type</option>{(destinationHostel.rooms || []).filter((room) => (room.available_room_labels || []).length).map((room) => <option key={room.type} value={room.type}>{room.type} · KSh {Number(room.rent_kes || 0).toLocaleString()}/{room.period}</option>)}</select></label><label>Room number<select required disabled={!destinationRoom} value={moveDraft.room_number} onChange={(event) => setMoveDraft((d) => ({ ...d, room_number: event.target.value }))}><option value="">Choose a room</option>{(destinationRoom?.available_room_labels || []).map((room) => <option key={room.room_number} value={room.room_number}>{room.room_number} · {room.spaces_available} spaces available</option>)}</select></label></>}<div className="student-accommodation-two-fields"><label>Proposed move-out date<input required type="date" min={new Date().toISOString().slice(0,10)} value={moveDraft.move_out} onChange={(event) => setMoveDraft((d) => ({ ...d, move_out: event.target.value, move_in: d.move_in && d.move_in < event.target.value ? event.target.value : d.move_in }))}/></label><label>Proposed move-in date<input required type="date" min={moveDraft.move_out || new Date().toISOString().slice(0,10)} value={moveDraft.move_in} onChange={(event) => setMoveDraft((d) => ({ ...d, move_in: event.target.value }))}/></label></div><label>Reason / note (optional)<textarea maxLength="1200" value={moveDraft.reason} onChange={(event) => setMoveDraft((d) => ({ ...d, reason: event.target.value }))} placeholder="Share any useful details with both landlords"/></label><button className="primary-button" disabled={busy || !moveDraft.room_number}>{busy ? 'Sending…' : 'Request hostel move'}</button></form>}

      {(data.moves || []).length > 0 && <section className="student-roommate-invitations student-move-status"><h3>Hostel moves</h3>{data.moves.map((move) => <article key={`move-${move.id}`}><div><strong>{move.current_hostel} · Room {move.current_room} → {move.destination_hostel} · Room {move.destination_room_number}</strong><small>Move out {move.agreed_move_out_date || move.requested_move_out_date} · Move in {move.agreed_move_in_date || move.requested_move_in_date} · {move.status.replaceAll('_', ' ')}</small>{move.response_note && <small>{move.response_note}</small>}</div><span className={`student-accommodation-status ${move.status}`}>{move.status.replaceAll('_', ' ')}</span></article>)}</section>}

      <div className="student-accommodation-actions-grid">
        {activeAssignments.length > 0 && <form className="student-accommodation-form" onSubmit={sendPayment}><h3>Report a payment</h3><p>Your report goes to the landlord for confirmation. A record remains visible to the Accommodation Manager while pending.</p><label>Room<select required value={paymentAssignment} onChange={(event) => setPaymentAssignment(event.target.value)}><option value="">Select assigned room</option>{activeAssignments.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · Room {item.room_number}</option>)}</select></label><div className="student-accommodation-two-fields"><label>Payment type<select value={paymentType} onChange={(event) => setPaymentType(event.target.value)}><option value="rent">Rent</option><option value="deposit">Deposit</option></select></label><label>Amount (KSh)<input required type="number" min="1" max="10000000" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder="Amount paid"/></label></div>{paymentType === 'rent' && selectedPaymentRoom && <p className="student-current-rent-period">This report will be recorded for <strong>{selectedPaymentRoom.current_period_label}</strong>{selectedPaymentRoom.rent_due_date ? ` · due ${selectedPaymentRoom.rent_due_date}` : ''}.</p>}<div className="student-accommodation-two-fields"><label>Method<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="mpesa">M-Pesa</option><option value="cash">Cash</option></select></label><label>{paymentMethod === 'mpesa' ? 'M-Pesa transaction code' : 'Reference (optional)'}<input required={paymentMethod === 'mpesa'} maxLength="100" value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="e.g. QWE123ABC"/></label></div><label>Message for landlord (optional)<textarea maxLength="500" value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} placeholder="Add a note about this payment"/></label><button className="primary-button" disabled={busy || !paymentAssignment}>{busy ? 'Sending…' : 'Send payment report'}</button></form>}
        <form className="student-accommodation-form" onSubmit={sendIssue}><h3>Report an accommodation issue</h3><p>Choose whether to contact your landlord or send the report directly to the Accommodation Manager.</p><label>Send report to<select value={issueRoute} onChange={(event) => setIssueDestination(event.target.value)}><option value="landlord" disabled={!activeAssignments.length}>My landlord</option><option value="manager">Accommodation Manager directly</option></select></label>{issueRoute === 'landlord' ? <label>Room<select required value={issueAssignment} onChange={(event) => setIssueAssignment(event.target.value)}><option value="">Select assigned room</option>{activeAssignments.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · Room {item.room_number}</option>)}</select></label> : <><label>Room assignment (optional)<select value={issueAssignment} onChange={(event) => { setIssueAssignment(event.target.value); const selected = activeAssignments.find((item) => String(item.id) === event.target.value); if (selected) setIssueHostel(String(selected.hostel_id)) }}><option value="">No assigned room</option>{activeAssignments.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · Room {item.room_number}</option>)}</select></label><label>Related hostel (optional)<select value={issueHostel} onChange={(event) => setIssueHostel(event.target.value)}><option value="">General accommodation issue</option>{hostels.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · {item.area}</option>)}</select></label></> }<label>Issue type<select value={issueCategory} onChange={(event) => setIssueCategory(event.target.value)}>{['Plumbing','Electrical','Internet','Security','Cleaning','Furniture','Other'].map((item) => <option key={item}>{item}</option>)}</select></label><label>What needs attention?<textarea required maxLength="2500" rows="3" value={issueDescription} onChange={(event) => setIssueDescription(event.target.value)} placeholder="Describe what happened and when"/></label>{issueCategory === 'Security' && <p className="student-current-rent-period">Security reports are sent to the Accommodation Manager immediately.</p>}<button className="primary-button" disabled={busy || (issueRoute === 'landlord' && !issueAssignment) || !issueDescription.trim()}>{busy ? 'Sending…' : issueRoute === 'manager' ? 'Send directly to manager' : 'Send to landlord'}</button></form>
      </div>

      <div className="student-accommodation-records"><h3>Request, payment &amp; issue history</h3>
        {(data.requests || []).map((item) => <article key={`request-${item.id}`}><span className={`student-accommodation-status ${item.status}`}>{item.status}</span><div><strong>{item.hostel_name} · {item.room_type}</strong><small>{item.status === 'approved' ? `Room ${item.assigned_room_number} assigned` : `Requested ${new Date(`${item.created_at}Z`).toLocaleDateString()}`}</small></div></article>)}
        {(data.payments || []).map((item) => <article key={`payment-${item.id}`}><span className={`student-accommodation-status ${item.status}`}>{item.status}</span><div><strong>{item.payment_type === 'deposit' ? 'Deposit' : `Rent · ${item.period_label || 'Legacy period'}`} · {kes(item.amount_kes)}</strong><small>{item.method.toUpperCase()}{item.reference ? ` · ${item.reference}` : ''} · {new Date(`${item.paid_at}Z`).toLocaleDateString()}</small></div><button className="outline-button" type="button" onClick={() => printHostelReceipt(item)}>Print / save</button></article>)}
        {(data.issues || []).map((item) => <article key={`issue-${item.id}`}><span className={`student-accommodation-status ${item.status}`}>{item.status.replaceAll('_', ' ')}</span><div><strong>{item.category} · {item.report_source === 'manager_direct' ? 'Sent to manager' : 'Landlord report'}</strong><small>{item.description}{item.landlord_response ? ` · Landlord: ${item.landlord_response}` : ''}{item.manager_response ? ` · Manager: ${item.manager_response}` : ''}</small></div></article>)}
        {!data.requests?.length && !data.payments?.length && !data.issues?.length && <p>No hostel activity yet.</p>}
      </div>
    </>}
  </section>
}
