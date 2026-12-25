import { auth } from './firebase.js';

export async function adminAction(action, data) {
  const token = await auth.currentUser.getIdToken();
  const response = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...data, action }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || 'The server did not respond. Please try again.');
  return result;
}
