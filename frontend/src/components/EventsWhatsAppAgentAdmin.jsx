import { useCallback, useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { apiEndpoint } from '../lib/apiConfig'
import { WhatsAppLogo } from './BrandLogos'
import './SokoWhatsAppAgentAdmin.css'

const API_URL = apiEndpoint(import.meta.env.VITE_EVENTS_AGENT_API_URL, 'events_whatsapp_agent.php')

async function request(action) {
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw new Error('Sign in again to connect the Events & Clubs WhatsApp agent.')
  const response = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
    method: action === 'disconnect' ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The WhatsApp agent could not complete that request.')
  return result
}

export default function EventsWhatsAppAgentAdmin() {
  const [agent, setAgent] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setAgent(await request('status'))
      setError('')
    } catch (loadError) {
      setAgent(null)
      setError(loadError.message || 'Start the local Events WhatsApp agent service.')
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 4000)
    return () => window.clearInterval(timer)
  }, [refresh])

  async function disconnect() {
    if (!window.confirm('Disconnect this WhatsApp number from the Events & Clubs agent? You will need to scan a new QR to reconnect.')) return
    setBusy(true)
    setError('')
    try { await request('disconnect'); await refresh() }
    catch (disconnectError) { setError(disconnectError.message || 'WhatsApp could not be disconnected.') }
    finally { setBusy(false) }
  }

  const connected = agent?.state === 'connected'
  const needsPairing = agent?.state === 'qr'
  return <main className="soko-agent-admin">
    <header className="soko-agent-heading"><span className="soko-agent-brand"><WhatsAppLogo size={33}/></span><div><span className="eyebrow">EVENTS, CLUBS &amp; SOCIETIES · SYSTEM ADMIN</span><h1>WhatsApp Events Agent</h1><p>Connect a WhatsApp number so students can find event and club details with a message.</p></div></header>
    {error && <div className="soko-agent-alert" role="alert"><b>Agent service unavailable</b><p>{error}</p><small>Start the Events WhatsApp agent service from <code>backend/whatsapp-agent</code>.</small></div>}
    {agent && <section className="soko-agent-card">
      <div className="soko-agent-status"><span className={`soko-agent-dot ${connected ? 'online' : needsPairing ? 'pairing' : ''}`}/><strong>{connected ? `Connected · +${agent.phone}` : needsPairing ? 'Waiting for QR scan' : agent.state === 'authenticated' ? 'Finishing WhatsApp connection…' : agent.state || 'Starting'}</strong><button type="button" className="soko-agent-refresh" onClick={() => void refresh()}>Refresh</button></div>
      {needsPairing && agent.qr && <div className="soko-agent-pairing"><img className="soko-agent-qr" src={agent.qr} alt="WhatsApp device linking QR code"/><div><h2>Link the Events &amp; Clubs number</h2><ol><li>Open WhatsApp on the phone you want to use for Events &amp; Clubs.</li><li>Tap <b>⋮</b> or <b>Settings</b>, then <b>Linked devices</b>.</li><li>Choose <b>Link a device</b> and scan this QR code.</li></ol><p>The QR expires periodically. This page refreshes it automatically while waiting.</p></div></div>}
      {connected && <div className="soko-agent-connected"><div><h2>Your Events &amp; Clubs agent is online</h2><p>Number <b>+{agent.phone}</b> is paired. Students can message a club or event name to receive published details and a link to join or get a ticket.</p><small>It answers direct messages sent to this number; groups and status messages are ignored.</small></div><button type="button" className="soko-agent-disconnect" disabled={busy} onClick={() => void disconnect()}>{busy ? 'Disconnecting…' : 'Disconnect number'}</button></div>}
      {agent.error && <p className="soko-agent-error">{agent.error}</p>}
    </section>}
    <section className="soko-agent-capabilities"><h2>What students can message</h2><div><article><b>Find a club</b><code>Debate Society</code></article><article><b>Find an event</b><code>Freshers Night</code></article><article><b>Get help</b><code>help</code></article></div><p>Replies use published event and approved club information from the connected Events &amp; Clubs Google Sheet. Private organizer requests and ticket-holder details are never returned.</p></section>
  </main>
}
