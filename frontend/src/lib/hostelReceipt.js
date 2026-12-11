function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
}

export function printHostelReceipt(payment) {
  const popup = window.open('', '_blank', 'width=760,height=900')
  if (!popup) {
    window.alert('Allow pop-ups for this site to print or save the payment record as PDF.')
    return
  }
  popup.opener = null
  const status = payment.status === 'confirmed' ? 'CONFIRMED RECEIPT' : payment.status === 'rejected' ? 'REJECTED PAYMENT REPORT' : 'PENDING LANDLORD CONFIRMATION'
  const number = payment.receipt_number || `CC-HSTL-${new Date(payment.created_at || Date.now()).getFullYear()}-${String(payment.id).padStart(7, '0')}`
  const rows = [
    ['Receipt / record no.', number],
    ['Student', payment.student_name || 'Student'],
    ['Registration number', payment.registration_number || 'Not provided'],
    ['Landlord', payment.landlord_name || 'Landlord'],
    ['Hostel', payment.hostel_name || 'Accommodation'],
    ['Room', payment.room_number || 'Not assigned'],
    ['Payment type', payment.payment_type === 'deposit' ? 'Room deposit' : 'Rent'],
    ...(payment.payment_type === 'rent' && payment.period_label ? [['Rent period', payment.period_label]] : []),
    ['Amount', `KSh ${Number(payment.amount_kes || 0).toLocaleString()}`],
    ['Method', String(payment.method || '').toUpperCase()],
    ['Transaction / reference', payment.reference || 'Not provided'],
    ['Payment date', payment.paid_at ? new Date(`${String(payment.paid_at).replace(' ', 'T')}Z`).toLocaleString('en-KE') : 'Not provided'],
    ...(payment.payment_note ? [['Student / landlord note', payment.payment_note]] : []),
    ['Record status', status],
  ]
  const body = rows.map(([label, value]) => `<div class="row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(number)}</title><style>*{box-sizing:border-box}body{margin:0;padding:32px;background:#f2f5f2;color:#203c2a;font:14px Arial,sans-serif}.receipt{max-width:720px;margin:auto;padding:34px;background:#fff;border:1px solid #dce7dd;border-radius:18px;box-shadow:0 12px 36px #1b3c2512}.brand{color:#267044;font-size:11px;font-weight:800;letter-spacing:1.6px}.head{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding-bottom:20px;border-bottom:1px solid #e2eae3}.head h1{margin:8px 0 0;font-size:25px}.pill{padding:9px 11px;border-radius:999px;background:${payment.status === 'confirmed' ? '#e8f6eb' : payment.status === 'rejected' ? '#fff0ed' : '#fff5df'};color:${payment.status === 'confirmed' ? '#24713d' : payment.status === 'rejected' ? '#a3483b' : '#8b681d'};font-size:10px;font-weight:800;text-align:center}.rows{display:grid;grid-template-columns:1fr 1fr;gap:0 26px;margin-top:15px}.row{display:grid;gap:5px;padding:13px 0;border-bottom:1px solid #eef2ee}.row span{color:#77847a;font-size:10px;text-transform:uppercase;letter-spacing:.5px}.row strong{font-size:13px;overflow-wrap:anywhere}.foot{margin-top:24px;padding-top:15px;border-top:1px solid #e2eae3;color:#758178;font-size:10px;line-height:1.6}.actions{display:flex;justify-content:center;margin:20px auto 0}.actions button{border:0;border-radius:10px;padding:12px 18px;background:#236d40;color:#fff;font-weight:800;cursor:pointer}@media(max-width:600px){body{padding:10px}.receipt{padding:20px 16px}.head{display:grid}.rows{grid-template-columns:1fr}}@media print{body{padding:0;background:#fff}.receipt{max-width:none;border:0;border-radius:0;box-shadow:none;padding:0}.actions{display:none}}</style></head><body><main class="receipt"><header class="head"><div><div class="brand">CHUKA COMRADES · ACCOMMODATION</div><h1>Payment record</h1></div><span class="pill">${escapeHtml(status)}</span></header><section class="rows">${body}</section><footer class="foot">A pending or rejected entry is a payment report, not proof that payment was received. Confirmed entries are official landlord-confirmed receipts. Keep this record for your accommodation history.</footer></main><div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div></body></html>`)
  popup.document.close()
}
