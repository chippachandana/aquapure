import { auth } from './firebase.js';
import { HttpError } from './errors.js';

export async function requireUser(req) {
  const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!match) throw new HttpError(401, 'unauthenticated', 'Please log in again.');
  const service = auth();
  try {
    const token = await service.verifyIdToken(match[1]);
    return { uid: token.uid, email: token.email || '', admin: token.admin === true };
  } catch {
    throw new HttpError(401, 'unauthenticated', 'Your session has expired. Please log in again.');
  }
}

export async function requireAdmin(req) {
  const caller = await requireUser(req);
  if (!caller.admin) throw new HttpError(403, 'not-admin', 'Administrator access is required.');
  return caller;
}

export function sendError(res, error) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: { code: error.code, message: error.message } });
  }
  console.error('Unexpected API error:', error);
  return res.status(500).json({ error: { code: 'internal', message: 'Something went wrong. Please try again.' } });
}

// Builds a POST endpoint that dispatches on body.action.
export function actionHandler(authenticate, actions) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (req.method !== 'POST') throw new HttpError(405, 'method-not-allowed', 'Use POST.');
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const caller = await authenticate(req);
      const run = Object.hasOwn(actions, body.action) ? actions[body.action] : null;
      if (!run) throw new HttpError(400, 'unknown-action', 'Unknown action.');
      res.status(200).json(await run(caller, body));
    } catch (error) {
      sendError(res, error);
    }
  };
}
