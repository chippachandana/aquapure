import { readFileSync } from 'node:fs';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { HttpError } from './errors.js';

const PROJECT_ID = 'aquapure-435fd';

// Vercel: FIREBASE_SERVICE_ACCOUNT_BASE64. Local: a path to the key file also works.
function loadServiceAccount() {
  const { FIREBASE_SERVICE_ACCOUNT_BASE64, FIREBASE_SERVICE_ACCOUNT_PATH } = process.env;
  let raw;
  if (FIREBASE_SERVICE_ACCOUNT_BASE64) {
    raw = Buffer.from(FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8');
  } else if (FIREBASE_SERVICE_ACCOUNT_PATH) {
    raw = readFileSync(FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8');
  } else {
    throw new HttpError(503, 'server-not-configured', 'The server is missing its Firebase credentials.');
  }
  const account = JSON.parse(raw);
  if (account.project_id !== PROJECT_ID) {
    throw new HttpError(503, 'server-not-configured', 'The Firebase credentials belong to another project.');
  }
  return account;
}

function app() {
  return getApps()[0] || initializeApp({ credential: cert(loadServiceAccount()) });
}

export const db = () => getFirestore(app());
export const auth = () => getAuth(app());
export const messaging = () => getMessaging(app());
