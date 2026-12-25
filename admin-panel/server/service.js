import { FieldValue } from 'firebase-admin/firestore';
import { SERVICE_STATUS, SERVICE_TRANSITIONS, SERVICE_TYPES } from '../shared/statuses.js';
import { HttpError } from './errors.js';
import * as validate from './validate.js';

const DAY = 24 * 60 * 60 * 1000;

export function serviceDate(value, now = new Date()) {
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value || '')
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
  if (!valid) throw new HttpError(400, 'invalid-input', 'Choose a valid service date.');
  const last = validate.todayInIndia(new Date(now.getTime() + 60 * DAY));
  if (value <= validate.todayInIndia(now) || value > last) {
    throw new HttpError(400, 'invalid-input', 'Choose a service date within the next 60 days.');
  }
  return value;
}

export async function createServiceRequest(db, caller, body) {
  if (!SERVICE_TYPES.includes(body.serviceType)) throw new HttpError(400, 'invalid-input', 'Choose a service type.');
  const requestId = validate.stableId('SRV-', caller.uid, validate.requestId(body.requestId));
  const record = {
    requestId,
    customerId: caller.uid,
    customerName: validate.text(body.contact?.name, 'Full name', { min: 2, max: 80 }),
    customerEmail: validate.email(body.contact?.email),
    customerPhone: validate.phone(body.contact?.phone),
    productName: validate.text(body.productName, 'Product', { max: 120 }),
    serviceType: body.serviceType,
    issue: validate.text(body.issue, 'Description', { min: 5, max: 1000 }),
    preferredDate: serviceDate(body.preferredDate),
    address: validate.address(body.address),
    status: 'requested',
    statusHistory: [{ status: 'requested', at: new Date() }],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
  const ref = db.collection('serviceRequests').doc(requestId);
  return db.runTransaction(async (tx) => {
    const [existing, user] = await tx.getAll(ref, db.collection('users').doc(caller.uid));
    if (existing.exists) return { request: existing.data(), created: false };
    if (!['customer', 'dealer'].includes(user.data()?.role)) {
      throw new HttpError(403, 'not-allowed', 'This account cannot book a service.');
    }
    tx.set(ref, record);
    return { request: record, created: true };
  });
}

export async function changeServiceStatus(db, requestId, nextStatus) {
  if (!Object.hasOwn(SERVICE_STATUS, nextStatus)) throw new HttpError(400, 'invalid-input', 'Unknown service status.');
  const ref = db.collection('serviceRequests').doc(validate.docId(requestId, 'service request'));
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpError(404, 'not-found', 'Service request not found.');
    const request = snap.data();
    if (!SERVICE_TRANSITIONS[request.status].includes(nextStatus)) {
      throw new HttpError(409, 'invalid-transition',
        `A request that is ${SERVICE_STATUS[request.status]} cannot become ${SERVICE_STATUS[nextStatus]}.`);
    }
    const changes = {
      status: nextStatus,
      statusHistory: [...request.statusHistory, { status: nextStatus, at: new Date() }],
      updatedAt: FieldValue.serverTimestamp(),
    };
    tx.update(ref, changes);
    return { ...request, ...changes };
  });
}
