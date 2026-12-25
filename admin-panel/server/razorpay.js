import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from './errors.js';
import { markOrderPaid } from './orders.js';

const API = 'https://api.razorpay.com/v1';

export function razorpayKeys() {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!id || !secret) {
    throw new HttpError(503, 'payments-not-configured', 'Online payment is not available yet. Please choose Cash on Delivery.');
  }
  // This project must never take real money.
  if (!id.startsWith('rzp_test_')) {
    throw new HttpError(503, 'payments-not-configured', 'Only Razorpay test-mode keys are allowed.');
  }
  return { id, secret };
}

async function call(path, body) {
  const { id, secret } = razorpayKeys();
  let response;
  try {
    response = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new HttpError(502, 'payment-gateway', 'The payment service did not respond. Please try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('Razorpay error', response.status, data.error?.code, data.error?.description);
    throw new HttpError(502, 'payment-gateway', 'The payment service rejected the request. Please try again.');
  }
  return data;
}

export function signatureIsValid(razorpayOrderId, paymentId, signature, secret) {
  if (typeof signature !== 'string' || typeof paymentId !== 'string') return false;
  const expected = createHmac('sha256', secret).update(`${razorpayOrderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Returns what the checkout page needs, creating the Razorpay order once.
export async function startPayment(db, order) {
  if (order.paymentMethod !== 'razorpay' || order.orderStatus !== 'awaiting_payment') {
    throw new HttpError(409, 'not-payable', 'This order is not waiting for a payment.');
  }
  const { id: keyId } = razorpayKeys();
  const amount = Math.round(order.total * 100);
  let razorpayOrderId = order.razorpay?.orderId;
  if (!razorpayOrderId) {
    const created = await call('/orders', {
      amount,
      currency: 'INR',
      receipt: `${order.orderId}-${Date.now().toString(36)}`,
      notes: { orderId: order.orderId },
    });
    razorpayOrderId = created.id;
    await db.collection('orders').doc(order.orderId).update({ razorpay: { orderId: razorpayOrderId } });
  }
  return { keyId, razorpayOrderId, amount, currency: 'INR' };
}

// Settles a payment only when Razorpay itself reports the right order and amount.
export async function settlePayment(db, order, payment) {
  const amount = Math.round(order.total * 100);
  if (payment.order_id !== order.razorpay.orderId || payment.amount !== amount || payment.currency !== 'INR') {
    throw new HttpError(409, 'payment-mismatch', 'The payment does not match this order.');
  }
  const settled = payment.status === 'authorized'
    ? await call(`/payments/${payment.id}/capture`, { amount, currency: 'INR' })
    : payment;
  if (settled.status !== 'captured') return { order, changed: false };
  return markOrderPaid(db, order.orderId, settled);
}

export async function confirmCallback(db, order, body) {
  const { secret } = razorpayKeys();
  const paymentId = body.razorpay_payment_id;
  // Uses the Razorpay order ID stored on our side, never the posted one.
  if (!order.razorpay?.orderId || !signatureIsValid(order.razorpay.orderId, paymentId, body.razorpay_signature, secret)) {
    throw new HttpError(400, 'bad-signature', 'The payment could not be verified.');
  }
  return settlePayment(db, order, await call(`/payments/${encodeURIComponent(paymentId)}`));
}

// Covers a phone that lost connection after paying: ask Razorpay directly.
export async function reconcile(db, order) {
  if (order.paymentStatus === 'paid' || !order.razorpay?.orderId) return { order, changed: false };
  const { items = [] } = await call(`/orders/${order.razorpay.orderId}/payments`);
  const good = items.find((payment) => ['captured', 'authorized'].includes(payment.status));
  return good ? settlePayment(db, order, good) : { order, changed: false };
}
