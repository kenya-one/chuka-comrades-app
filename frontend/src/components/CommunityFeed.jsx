import { useCallback, useEffect, useMemo, useState } from 'react'
import { communityApi } from '../lib/community'
import './CommunityFeed.css'

const publicAsset = (filename) => `${import.meta.env.BASE_URL}${filename}`

const CATEGORIES = ['General', 'Question', 'Housing', 'Opportunity', 'Lost & Found', 'Student Requests']

function timeLabel(value) {
  if (!value) return ''
  const date = new Date(`${String(value).replace(' ', 'T')}Z`)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' }).format(date)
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

function Avatar({ src, name, size = 'normal' }) {
  return <span className={`community-avatar${size === 'small' ? ' small' : ''}`}>{src ? <img src={src} alt=""/> : (name || 'C').trim().slice(0, 1).toUpperCase()}</span>
}

export default function CommunityFeed({ user, profile, photo, events = [], organizations = [], onOpenEvents, onOpenClubs, onRefreshEvents }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)
  const [draft, setDraft] = useState('')
  const [category, setCategory] = useState('General')
  const [filter, setFilter] = useState('All updates')
  const [error, setError] = useState('')
  const [openComments, setOpenComments] = useState(null)
  const [comments, setComments] = useState({})
  const [commentDraft, setCommentDraft] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)
  const [workingPost, setWorkingPost] = useState(null)

  const loadFeed = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await communityApi.feed()
      setPosts(result.posts || [])
    } catch (loadError) {
      setError(loadError.message || 'Could not load the community feed.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadFeed() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadFeed, user?.uid])

  const feedItems = useMemo(() => [
    ...posts.map((item) => ({ ...item, feedType: 'post', feedDate: item.created_at })),
    ...events.filter((item) => ['published', 'registration_open'].includes(item.status)).map((item) => ({ ...item, feedType: 'event', feedDate: item.createdAt || item.startAt })),
    ...organizations.map((item) => ({ ...item, feedType: 'organization', feedDate: item.createdAt })),
    ...organizations.flatMap((organization) => (organization.posts || []).map((item) => ({ ...item, feedType: 'club_post', organizationName: organization.name, organizationLogoUrl: organization.logoUrl, feedDate: item.createdAt }))),
  ].sort((a, b) => new Date(b.feedDate || 0).getTime() - new Date(a.feedDate || 0).getTime()), [posts, events, organizations])
  const filters = ['All updates', 'Posts', 'Events', 'Clubs & societies', ...CATEGORIES]
  const visibleItems = useMemo(() => feedItems.filter((item) => {
    if (filter === 'All updates') return true
    if (filter === 'Posts') return ['post', 'club_post'].includes(item.feedType)
    if (filter === 'Events') return item.feedType === 'event'
    if (filter === 'Clubs & societies') return ['organization', 'club_post'].includes(item.feedType)
    return item.feedType === 'post' && item.category === filter
  }), [feedItems, filter])
  const displayName = profile?.fullName || user?.displayName || user?.email?.split('@')[0] || 'Chuka Comrade'
  const avatar = photo || user?.photoURL || ''

  async function submitPost(event) {
    event.preventDefault()
    if (draft.trim().length < 3) return
    setPosting(true)
    setError('')
    try {
      const result = await communityApi.createPost(draft.trim(), category)
      setPosts((current) => [result.post, ...current])
      setDraft('')
      setCategory('General')
    } catch (submitError) {
      setError(submitError.message || 'Could not publish your post.')
    } finally {
      setPosting(false)
    }
  }

  async function toggleReaction(post) {
    setWorkingPost(post.id)
    setError('')
    try {
      const result = await communityApi.toggleReaction(post.id)
      setPosts((current) => current.map((item) => item.id === post.id ? { ...item, reacted: result.reacted ? 1 : 0, reaction_count: result.reaction_count } : item))
    } catch (reactionError) {
      setError(reactionError.message || 'Could not update your reaction.')
    } finally {
      setWorkingPost(null)
    }
  }

  async function toggleComments(post) {
    if (openComments === post.id) { setOpenComments(null); return }
    setOpenComments(post.id)
    setCommentDraft('')
    if (comments[post.id]) return
    try {
      const result = await communityApi.comments(post.id)
      setComments((current) => ({ ...current, [post.id]: result.comments || [] }))
    } catch (commentError) {
      setError(commentError.message || 'Could not load replies.')
    }
  }

  async function submitComment(event, post) {
    event.preventDefault()
    if (commentDraft.trim().length < 2) return
    setCommentBusy(true)
    try {
      const result = await communityApi.createComment(post.id, commentDraft.trim())
      setComments((current) => ({ ...current, [post.id]: [...(current[post.id] || []), result.comment] }))
      setPosts((current) => current.map((item) => item.id === post.id ? { ...item, comment_count: Number(item.comment_count || 0) + 1 } : item))
      setCommentDraft('')
    } catch (commentError) {
      setError(commentError.message || 'Could not publish your reply.')
    } finally {
      setCommentBusy(false)
    }
  }

  return (
    <section className="community-feed-page" aria-labelledby="community-feed-title">
      <header className="community-feed-heading">
        <div>
          <span className="eyebrow">CHUKA COMRADES · COMMUNITY</span>
          <h1 id="community-feed-title">Your campus, in the loop.</h1>
          <p>Questions, useful updates, opportunities, and conversations from Chuka comrades.</p>
        </div>
        <div className="community-feed-identity"><Avatar src={avatar} name={displayName}/><span><strong>{displayName}</strong><small>{profile?.accountType === 'class_rep' ? 'Class Representative' : 'Student account'}</small></span></div>
      </header>

      <div className="community-feed-layout">
        <div className="community-feed-main">
          <form className="community-composer" onSubmit={submitPost}>
            <div className="community-composer-row"><Avatar src={avatar} name={displayName}/><textarea aria-label="Write a community post" maxLength={2000} rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Share an update, ask a question, or let comrades know what you need…"/></div>
            <div className="community-composer-actions"><label className="community-category-label"><span>Post as</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label><span className="community-char-count">{draft.length}/2000</span><button className="primary-button" type="submit" disabled={posting || draft.trim().length < 3}>{posting ? 'Posting…' : 'Share with community'}</button></div>
          </form>

          <div className="community-feed-toolbar"><div className="community-filter-list" aria-label="Filter community updates">{filters.map((item) => <button key={item} type="button" className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div><button type="button" className="community-refresh" onClick={() => { void loadFeed(); void onRefreshEvents?.() }} disabled={loading} aria-label="Refresh feed">↻</button></div>
          {error && <p className="form-message error-message community-feed-error" role="alert">{error}</p>}
          {loading ? <div className="community-feed-empty"><span className="community-feed-spinner"/><p>Loading your community feed…</p></div> : visibleItems.length === 0 ? (
            <div className="community-feed-empty"><span className="community-empty-mark">◎</span><h2>{filter === 'All updates' ? 'Start the conversation' : `No ${filter.toLowerCase()} yet`}</h2><p>{filter === 'All updates' ? 'Share the first helpful update, question, or opportunity with your campus community.' : 'Try another category or share the first update in this section.'}</p></div>
          ) : (
            <div className="community-post-list">{visibleItems.map((post) => post.feedType === 'event' ? (
              <article className="community-post-card community-aggregate-card" key={`event-${post.id}`}>
                <header className="community-post-header"><span className="community-aggregate-icon">▦</span><div className="community-post-byline"><strong>{post.organizationName || 'Campus event'}</strong><span>Event <b>·</b> {post.category || 'Campus event'}</span></div></header>
                <img className="community-post-image community-event-poster" src={post.imageUrl ? clubImageSource(post.imageUrl) : '/events-logo.jpg'} alt={`${post.title} event logo`} loading="lazy" onError={(imageEvent) => { imageEvent.currentTarget.onerror = null; imageEvent.currentTarget.src = '/events-logo.jpg' }}/>
                <h2 className="community-aggregate-title">{post.title}</h2><p className="community-post-body">{post.description || 'Join your campus community for this event.'}</p>
                <div className="community-aggregate-meta"><span>{post.startAt ? new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(post.startAt)) : 'Date to be announced'}</span><span>{post.venue || 'Venue to be announced'}</span><span>{post.ticketType || 'Regular'} · {Number(post.ticketPriceKes || 0) > 0 ? `KSh ${Number(post.ticketPriceKes).toLocaleString()}` : 'Free'}</span></div>
                <footer className="community-post-actions"><button type="button" onClick={onOpenEvents}>Browse events &amp; tickets →</button></footer>
              </article>
            ) : post.feedType === 'organization' ? (
              <article className="community-post-card community-aggregate-card" key={`organization-${post.id}`}>
                <header className="community-post-header"><span className="community-aggregate-icon">◎</span><div className="community-post-byline"><strong>Clubs &amp; Societies</strong><span>{post.type?.replaceAll('_', ' ') || 'Student organization'}</span></div></header>
                <h2 className="community-aggregate-title">{post.name}</h2><p className="community-post-body">{post.description || 'A Chuka University student organization.'}</p>
                <footer className="community-post-actions"><button type="button" onClick={onOpenClubs}>Explore and follow →</button></footer>
              </article>
            ) : post.feedType === 'club_post' ? (
              <article className="community-post-card community-aggregate-card" key={`club-post-${post.id}`}>
                <header className="community-post-header"><Avatar src={clubImageSource(post.organizationLogoUrl)} name={post.organizationName}/><div className="community-post-byline"><strong>{post.organizationName}</strong><span>Club update <b>·</b> {post.authorName} · {timeLabel(post.createdAt)}</span></div></header>
                {post.body && <p className="community-post-body">{post.body}</p>}{post.imageUrl && <img className="community-post-image" src={clubImageSource(post.imageUrl)} alt={`${post.organizationName} club update`}/>}<footer className="community-post-actions"><button type="button" onClick={onOpenClubs}>Explore clubs &amp; societies →</button></footer>
              </article>
            ) : (
              <article className="community-post-card" key={post.id}>
                <header className="community-post-header"><Avatar src={post.author_avatar_url} name={post.author_name}/><div className="community-post-byline"><strong>{post.author_name}</strong><span>{post.category} <b>·</b> {timeLabel(post.created_at)}</span></div><span className="community-post-dot" aria-hidden="true">•••</span></header>
                <p className="community-post-body">{post.body}</p>
                <footer className="community-post-actions"><button type="button" className={Number(post.reacted) ? 'reacted' : ''} onClick={() => void toggleReaction(post)} disabled={workingPost === post.id} aria-pressed={Boolean(Number(post.reacted))}>♡ <span>{Number(post.reaction_count || 0) || 'Like'}</span></button><button type="button" className={openComments === post.id ? 'comments-open' : ''} onClick={() => void toggleComments(post)}>▤ <span>{Number(post.comment_count || 0) || 'Reply'}</span></button></footer>
                {openComments === post.id && <section className="community-comments" aria-label={`Replies to ${post.author_name}'s post`}>
                  {(comments[post.id] || []).map((comment) => <div className="community-comment" key={comment.id}><Avatar src={comment.author_avatar_url} name={comment.author_name} size="small"/><div><strong>{comment.author_name}</strong><p>{comment.body}</p><small>{timeLabel(comment.created_at)}</small></div></div>)}
                  <form className="community-comment-form" onSubmit={(event) => void submitComment(event, post)}><Avatar src={avatar} name={displayName} size="small"/><input aria-label="Write a reply" maxLength={1000} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Write a reply…"/><button type="submit" disabled={commentBusy || commentDraft.trim().length < 2}>{commentBusy ? '…' : 'Reply'}</button></form>
                </section>}
              </article>
            ))}</div>
          )}
        </div>

        <aside className="community-feed-aside"><img src={publicAsset('community-logo.jpg')} alt=""/><span className="eyebrow">BUILT FOR COMRADES</span><h2>Good campus life is shared.</h2><p>Ask a question, share a verified update, or help a fellow student find what they need.</p><div className="community-feed-aside-tip"><strong>Keep it helpful</strong><span>Protect private details. Confirm official information with the right university office.</span></div></aside>
      </div>
    </section>
  )
}
