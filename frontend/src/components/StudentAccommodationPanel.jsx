import { useCallback, useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { apiEndpoint } from '../lib/apiConfig'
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

export default function StudentAccommodationPanel() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [issueAssignment, setIssueAssignment] = useState('')
  const [issueCategory, setIssueCategory] = useState('Plumbing')
  const [issueDescription, setIssueDescription] = useState('')
  const [paymentAssignment, setPaymentAssignment] = useState('')
  const [paymentType, setPaymentType] = useState('rent')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('mpesa')
  const [paymentReference, setPaymentReference] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setData(await request('GET')) }
    catch (loadError) { setError(loadError.message || 'Accommodation records could not be loaded.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  async function submit(payload) {
    setBusy(true); setError(''); setNotice('')
    try { const result = await request('POST', payload); setNotice(result.message || 'Your request has been sent.'); await load(); return true }
    catch (submitError) { setError(submitError.message || 'Your request could not be sent.'); return false }
    finally { setBusy(false) }
  }

  async function sendIssue(event) {
    event.preventDefault()
    const sent = await submit({ action: 'report_issue', assignment_id: issueAssignment, category: issueCategory, description: issueDescription })
    if (sent) { setIssueDescription(''); setIssueAssignment('') }
  }

  async function sendPayment(event) {
    event.preventDefault()
    const sent = await submit({ action: 'report_payment', assignment_id: paymentAssignment, payment_type: paymentType, amount_kes: paymentAmount, method: paymentMethod, reference: paymentReference })
    if (sent) { setPaymentAmount(''); setPaymentReference('') }
  }

  async function respondToRoommateInvite(invitation, response) {
    await submit({ action: 'respond_roommate_invite', booking_id: invitation.booking_id, response })
  }

  const assignments = data?.assignments || []
  const activeAssignments = assignments.filter((item) => item.status === 'active')

  return <section className="student-accommodation-panel">
    <header><div><span className="eyebrow">YOUR ACCOMMODATION</span><h2>Room, payments &amp; support</h2><p>See your room assignment, track payment records, and contact your landlord about room issues.</p></div><button className="outline-button" type="button" disabled={loading} onClick={() => void load()}>{loading ? 'Refreshing…' : 'Refresh'}</button></header>
    {error && <p className="student-accommodation-message error" role="alert">{error}</p>}{notice && <p className="student-accommodation-message success" role="status">{notice}</p>}
    {loading && !data ? <p className="student-accommodation-empty">Loading your accommodation…</p> : data && <>
      <div className="student-accommodation-grid">
        {assignments.length ? assignments.map((assignment) => <article className="student-room-assignment" key={assignment.id}><div><span className={`student-accommodation-status ${assignment.status}`}>{assignment.status}</span><h3>{assignment.hostel_name}</h3><p>{assignment.area} · {assignment.landmark}</p></div><div className="student-room-number-card"><small>ROOM NUMBER</small><strong>{assignment.room_number}</strong></div><div className="student-room-costs"><span><small>ROOM TYPE</small><b>{assignment.room_type}</b></span><span><small>RENT PER PERIOD</small><b>{kes(assignment.rent_kes)}</b></span><span><small>DEPOSIT</small><b>{kes(assignment.deposit_kes)}</b></span></div>{assignment.roommates && <p className="student-roommates"><strong>Roommates:</strong> {assignment.roommates}</p>}</article>) : <div className="student-accommodation-empty"><span>⌂</span><h3>No room assigned yet</h3><p>Submit a request from a hostel listing. Once your landlord confirms a room, the room number will appear here.</p></div>}
      </div>

      {(data.group_invitations || []).length > 0 && <section className="student-roommate-invitations"><h3>Roommate invitations</h3><p>Accepting confirms you want to join the request. The landlord still has to approve and assign the room.</p>{data.group_invitations.map((invite) => <article key={invite.booking_id}><div><strong>{invite.organizer_name} invited you to share room {invite.requested_room_number}</strong><small>{invite.hostel_name} · {invite.room_type}</small></div><div><button type="button" className="outline-button" disabled={busy} onClick={() => void respondToRoommateInvite(invite, 'declined')}>Decline</button><button type="button" className="primary-button" disabled={busy} onClick={() => void respondToRoommateInvite(invite, 'accepted')}>Accept invite</button></div></article>)}</section>}

      {activeAssignments.length > 0 && <div className="student-accommodation-actions-grid">
        <form className="student-accommodation-form" onSubmit={sendPayment}><h3>Report a payment</h3><p>Your landlord will confirm the record. M-Pesa details are shared only with them.</p><label>Room<select required value={paymentAssignment} onChange={(event) => setPaymentAssignment(event.target.value)}><option value="">Select assigned room</option>{activeAssignments.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · Room {item.room_number}</option>)}</select></label><div className="student-accommodation-two-fields"><label>Payment type<select value={paymentType} onChange={(event) => setPaymentType(event.target.value)}><option value="rent">Rent</option><option value="deposit">Deposit</option></select></label><label>Amount (KSh)<input required type="number" min="1" max="10000000" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder="Amount paid"/></label></div><div className="student-accommodation-two-fields"><label>Method<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="mpesa">M-Pesa</option><option value="cash">Cash</option></select></label><label>{paymentMethod === 'mpesa' ? 'M-Pesa transaction code' : 'Reference (optional)'}<input required={paymentMethod === 'mpesa'} maxLength="100" value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="e.g. QWE123ABC"/></label></div><button className="primary-button" disabled={busy || !paymentAssignment}>{busy ? 'Sending…' : 'Send payment report'}</button></form>
        <form className="student-accommodation-form" onSubmit={sendIssue}><h3>Report a room issue</h3><p>Describe the issue clearly. Your landlord can update you here.</p><label>Room<select required value={issueAssignment} onChange={(event) => setIssueAssignment(event.target.value)}><option value="">Select assigned room</option>{activeAssignments.map((item) => <option key={item.id} value={item.id}>{item.hostel_name} · Room {item.room_number}</option>)}</select></label><label>Issue type<select value={issueCategory} onChange={(event) => setIssueCategory(event.target.value)}>{['Plumbing','Electrical','Internet','Security','Cleaning','Furniture','Other'].map((item) => <option key={item}>{item}</option>)}</select></label><label>What needs attention?<textarea required maxLength="2500" rows="3" value={issueDescription} onChange={(event) => setIssueDescription(event.target.value)} placeholder="Describe what happened and when"/></label><button className="primary-button" disabled={busy || !issueAssignment || !issueDescription.trim()}>{busy ? 'Sending…' : 'Send issue report'}</button></form>
      </div>}

      <div className="student-accommodation-records"><h3>Request, payment &amp; issue history</h3>
        {(data.requests || []).map((item) => <article key={`request-${item.id}`}><span className={`student-accommodation-status ${item.status}`}>{item.status}</span><div><strong>{item.hostel_name} · {item.room_type}</strong><small>{item.status === 'approved' ? `Room ${item.assigned_room_number} assigned` : `Requested ${new Date(`${item.created_at}Z`).toLocaleDateString()}`}</small></div></article>)}
        {(data.payments || []).map((item) => <article key={`payment-${item.id}`}><span className={`student-accommodation-status ${item.status}`}>{item.status}</span><div><strong>{item.payment_type} · {kes(item.amount_kes)}</strong><small>{item.method.toUpperCase()}{item.reference ? ` · ${item.reference}` : ''} · {new Date(`${item.paid_at}Z`).toLocaleDateString()}</small></div></article>)}
        {(data.issues || []).map((item) => <article key={`issue-${item.id}`}><span className={`student-accommodation-status ${item.status}`}>{item.status.replaceAll('_', ' ')}</span><div><strong>{item.category}</strong><small>{item.description}{item.landlord_response ? ` · Landlord: ${item.landlord_response}` : ''}</small></div></article>)}
        {!data.requests?.length && !data.payments?.length && !data.issues?.length && <p>No hostel activity yet.</p>}
      </div>
    </>}
  </section>
}
