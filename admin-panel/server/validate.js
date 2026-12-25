import { createHash } from 'node:crypto';
import { HttpError } from './errors.js';

const fail = (message) => {
  throw new HttpError(400, 'invalid-input', message);
};

export function text(value, label, { min = 1, max = 200 } = {}) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (clean.length < min) fail(`${label} is required.`);
  if (clean.length > max) fail(`${label} is too long.`);
  return clean;
}

export function phone(value) {
  const digits = String(value ?? '').replace(/[\s-]/g, '').replace(/^(\+91|0)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) fail('Enter a valid 10-digit Indian mobile number.');
  return digits;
}

export function email(value) {
  const clean = text(value, 'Email address').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) fail('Enter a valid email address.');
  return clean;
}

function coordinate(value, limit) {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
}

export function address(value) {
  const input = value && typeof value === 'object' ? value : {};
  const pincode = String(input.pincode ?? '').trim();
  if (!/^[1-9]\d{5}$/.test(pincode)) fail('Enter a valid 6-digit PIN code.');
  const latitude = coordinate(input.latitude, 90);
  const longitude = coordinate(input.longitude, 180);
  const located = latitude !== null && longitude !== null;
  return {
    line1: text(input.line1, 'House number and street'),
    area: text(input.area, 'Area'),
    city: text(input.city, 'City', { max: 80 }),
    state: text(input.state, 'State', { max: 80 }),
    pincode,
    latitude: located ? latitude : null,
    longitude: located ? longitude : null,
  };
}

export function requestId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(value)) fail('Invalid request ID.');
  return value;
}

export function docId(value, label) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) fail(`Invalid ${label}.`);
  return value;
}

// Merges duplicate lines so split quantities cannot dodge stock or minimum checks.
export function items(value) {
  if (!Array.isArray(value) || value.length === 0) fail('Your cart is empty.');
  if (value.length > 50) fail('Too many different products in one order.');
  const merged = new Map();
  for (const item of value) {
    const id = docId(item?.productId, 'product');
    const quantity = item.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) fail('Invalid product quantity.');
    merged.set(id, (merged.get(id) || 0) + quantity);
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

// Same user + same request ID always yields the same document ID, so a retried
// request finds the first record instead of creating a duplicate.
export function stableId(prefix, uid, request) {
  const hash = createHash('sha256').update(`${uid}:${request}`).digest();
  return prefix + [...hash.subarray(0, 10)].map((byte) => ALPHABET[byte % 32]).join('');
}

export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}
