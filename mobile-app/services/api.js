import { auth } from '../firebase';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  // answered = the server replied, so we know for certain nothing was created.
  constructor(message, code, answered) {
    super(message);
    this.code = code;
    this.answered = answered;
  }
}

export async function callApi(endpoint, action, data = {}) {
  if (!API_URL) throw new ApiError('The app is not connected to a server. Set EXPO_PUBLIC_API_URL.', 'no-api-url', true);
  const token = await auth.currentUser.getIdToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  let response;
  let result;
  try {
    response = await fetch(`${API_URL}/api/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...data, action }),
      signal: controller.signal,
    });
    result = await response.json();
  } catch {
    throw new ApiError('Could not reach the server. Check your internet connection and try again.', 'network', false);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new ApiError(result.error?.message || 'Something went wrong. Please try again.', result.error?.code, result.error?.code !== 'internal');
  }
  return result;
}

export const newRequestId = () =>
  `${Date.now().toString(36)}-${[1, 2, 3].map(() => Math.random().toString(36).slice(2, 10).padEnd(8, '0')).join('')}`;
