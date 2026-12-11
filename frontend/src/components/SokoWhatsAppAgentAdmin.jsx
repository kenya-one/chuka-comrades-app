import { useCallback, useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { apiEndpoint } from '../lib/apiConfig'
import { WhatsAppLogo } from './BrandLogos'
import './SokoWhatsAppAgentAdmin.css'

const API_URL = apiEndpoint(import.meta.env.VITE_SOKO_AGENT_API_URL, 'soko_whatsapp_agent.php')

async function request(action) {
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw new Error('Sign in again to connect the Soko WhatsApp agent.')
  const response = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
    method: action === 'disconnect' ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The WhatsApp agent could not complete that request.')
  return result
}

export default function SokoWhatsAppAgentAdmin() {
  const [agent, setAgent] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const status = await request('status')
      setAgent(status)
      setError('')
    } catch (loadError) {
      setAgent(null)
      setError(loadError.message || 'Start the local Soko WhatsApp agent service.')
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 4000)
    return () => window.clearInterval(timer)
  }, [refresh])

  async function disconnect() {
    if (!window.confirm('Disconnect this WhatsApp number from the Soko agent? You will need to scan a new QR to reconnect.')) return
    setBusy(true)
    setError('')
    try { await request('disconnect'); await refresh() }
    catch (disconnectError) { setError(disconnectError.message || 'WhatsApp could not be disconnected.') }
    finally { setBusy(false) }
  }

  const connected = agent?.state === 'connected'
  const needsPairing = agent?.state === 'qr'
  return <main className="soko-agent-admin">
    <header className="soko-agent-heading"><span className="soko-agent-brand"><WhatsAppLogo size={33}/></span><div><span className="eyebrow">CHUKA SOKO · SYSTEM ADMIN</span><h1>WhatsApp Soko Agent</h1><p>Connect the agent number to answer Soko questions, find listings, and track orders.</p></div></header>
    {error && <div className="soko-agent-alert" role="alert"><b>Agent service unavailable</b><p>{error}</p><small>In a terminal, run <code>npm start</code> from <code>backend/whatsapp-agent</code>.</small></div>}
    {agent && <section className="soko-agent-card">
      <div className="soko-agent-status"><span className={`soko-agent-dot ${connected ? 'online' : needsPairing ? 'pairing' : ''}`}/><strong>{connected ? `Connected · +${agent.phone}` : needsPairing ? 'Waiting for QR scan' : agent.state === 'authenticated' ? 'Finishing WhatsApp connection…' : agent.state || 'Starting'}</strong><button type="button" className="soko-agent-refresh" onClick={() => void refresh()}>Refresh</button></div>
      {needsPairing && agent.qr && <div className="soko-agent-pairing"><img className="soko-agent-qr" src={agent.qr} alt="WhatsApp device linking QR code"/><div><h2>Link the agent number</h2><ol><li>Open WhatsApp on the phone you want to use for the Soko agent.</li><li>Tap <b>⋮</b> or <b>Settings</b>, then <b>Linked devices</b>.</li><li>Choose <b>Link a device</b> and scan this QR code.</li></ol><p>The QR expires periodically. This page refreshes it automatically while waiting.</p></div></div>}
      {connected && <div className="soko-agent-connected"><div><h2>Your Soko agent is online</h2><p>Number <b>+{agent.phone}</b> is paired. It answers direct messages with Soko product search, order placement, and order tracking.</p><small>It handles one-to-one chats only; groups and status messages are ignored.</small></div><button type="button" className="soko-agent-disconnect" disabled={busy} onClick={() => void disconnect()}>{busy ? 'Disconnecting…' : 'Disconnect number'}</button></div>}
      {agent.error && <p className="soko-agent-error">{agent.error}</p>}
    </section>}
    <section className="soko-agent-capabilities"><h2>What customers can ask</h2><div><article><b>Find a listing</b><code>search gas</code></article><article><b>Place an order</b><code>order charcoal burner x 1</code></article><article><b>Track a request</b><code>my orders</code></article></div><p>Orders made in WhatsApp appear in the seller’s Soko dashboard. Sellers confirm them there; inventory is deducted only when the seller confirms a sale.</p></section>
  </main>
}
