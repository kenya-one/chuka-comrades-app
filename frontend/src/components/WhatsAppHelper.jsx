import { useEffect, useRef, useState } from 'react'
import { communityApi } from '../lib/community'
import { WhatsAppLogo } from './BrandLogos'
import './WhatsAppHelper.css'

const GREETING = 'Hi! I’m the Chuka Comrades helper. Ask me about using the app, campus life, events, housing, or student services. I’ll let you know when something needs confirmation from an official source.'

export default function WhatsAppHelper({ user }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([{ role: 'assistant', content: GREETING }])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, sending, open])
  if (!user) return null

  async function sendMessage(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return
    const next = [...messages, { role: 'user', content: text }]
    setMessages(next)
    setDraft('')
    setSending(true)
    setError('')
    try {
      const history = next.filter((_, index) => index > 0).slice(-10)
      const result = await communityApi.askAssistant(history)
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }])
    } catch (sendError) {
      setError(sendError.message || 'The helper could not reply. Try again shortly.')
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <div className="whatsapp-helper-root">
      {open && <section id="chuka-helper-panel" className="whatsapp-helper-panel" aria-label="Chuka Comrades WhatsApp Helper">
        <header className="whatsapp-helper-header"><span className="whatsapp-helper-logo"><WhatsAppLogo size={30}/></span><div><strong>Chuka Comrades Helper</strong><small><i/> AI campus assistant</small></div><button type="button" className="whatsapp-helper-close" onClick={() => setOpen(false)} aria-label="Close helper">×</button></header>
        <div className="whatsapp-helper-messages" role="log" aria-live="polite" aria-relevant="additions text">
          {messages.map((message, index) => <div className={`whatsapp-helper-message ${message.role}`} key={`${message.role}-${index}`}><p>{message.content}</p></div>)}
          {sending && <div className="whatsapp-helper-message assistant"><p className="whatsapp-helper-typing"><i/><i/><i/></p></div>}
          {error && <p className="whatsapp-helper-error" role="alert">{error}</p>}
          <div ref={endRef}/>
        </div>
        <form className="whatsapp-helper-form" onSubmit={sendMessage}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleKeyDown} maxLength={1600} rows={2} aria-label="Message the Chuka Comrades helper" placeholder="Ask a campus question…"/><button type="submit" disabled={sending || !draft.trim()} aria-label="Send message">➤</button></form>
        <p className="whatsapp-helper-privacy">AI replies may be inaccurate. Don’t send passwords, payment details, or private student records.</p>
      </section>}
      <button type="button" className={`whatsapp-helper-fab${open ? ' open' : ''}`} onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close Chuka Comrades Helper' : 'Open Chuka Comrades WhatsApp Helper'} aria-expanded={open} aria-controls="chuka-helper-panel"><WhatsAppLogo size={31}/>{!open && <span className="whatsapp-helper-fab-label">Ask Comrades AI</span>}</button>
    </div>
  )
}
