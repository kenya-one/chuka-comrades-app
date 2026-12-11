import { auth } from './firebase'
import { apiEndpoint } from './apiConfig'

const COMMUNITY_API_URL = apiEndpoint(import.meta.env.VITE_COMMUNITY_API_URL, 'community.php')
const ASSISTANT_API_URL = import.meta.env.VITE_ASSISTANT_API_URL || COMMUNITY_API_URL.replace(/community\.php(?:\?.*)?$/, 'assistant.php')

async function request(url, { method = 'GET', body } = {}) {
  const idToken = await auth.currentUser?.getIdToken()
  if (!idToken) throw new Error('Sign in to use the Chuka Community.')
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${idToken}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  let result
  try { result = await response.json() } catch { throw new Error('The community service returned an invalid response.') }
  if (!response.ok) throw new Error(result.error || 'The community service could not complete that request.')
  return result
}

export const communityApi = {
  feed: () => request(`${COMMUNITY_API_URL}?limit=40`),
  comments: (postId) => request(`${COMMUNITY_API_URL}?comments_for=${encodeURIComponent(postId)}`),
  createPost: (body, category) => request(COMMUNITY_API_URL, { method: 'POST', body: { action: 'create_post', body, category } }),
  toggleReaction: (postId) => request(COMMUNITY_API_URL, { method: 'POST', body: { action: 'toggle_reaction', post_id: postId } }),
  createComment: (postId, body) => request(COMMUNITY_API_URL, { method: 'POST', body: { action: 'create_comment', post_id: postId, body } }),
  askAssistant: (messages) => request(ASSISTANT_API_URL, { method: 'POST', body: { messages } }),
}
