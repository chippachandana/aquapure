import { FieldValue } from 'firebase-admin/firestore';
import { messaging } from './firebase.js';

const TIMEOUT = 6000;
const skipped = (reason) => ({ status: 'skipped', reason });

async function sendPush(db, uid, { title, body, data }) {
  const devices = await db.collection('users').doc(uid).collection('devices').get();
  if (devices.empty) return skipped('No registered device');
  const result = await messaging().sendEachForMulticast({
    tokens: devices.docs.map((device) => device.data().token),
    notification: { title, body },
    data,
    android: { priority: 'high', notification: { channelId: 'orders' } },
  });
  await Promise.all(result.responses.map((response, index) =>
    response.error?.code === 'messaging/registration-token-not-registered'
      ? devices.docs[index].ref.delete() : null));
  return result.successCount
    ? { status: 'accepted', provider: 'fcm', count: result.successCount }
    : { status: 'failed', provider: 'fcm', reason: result.responses[0].error?.code || 'unknown' };
}

async function sendEmail({ to, name, title, body, reference }) {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
    return skipped('EmailJS is not configured');
  }
  if (!to) return skipped('No email address');
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      accessToken: EMAILJS_PRIVATE_KEY,
      template_params: { to_email: to, to_name: name, subject: title, message: body, reference },
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const reply = (await response.text()).slice(0, 200);
  return response.ok
    ? { status: 'accepted', provider: 'emailjs' }
    : { status: 'failed', provider: 'emailjs', reason: `${response.status} ${reply}` };
}

async function sendSms({ to, body }) {
  const { TEXTBEE_API_KEY, TEXTBEE_DEVICE_ID } = process.env;
  if (!TEXTBEE_API_KEY) return skipped('TextBee is not configured');
  if (!to) return skipped('No mobile number');
  const response = await fetch('https://api.textbee.dev/api/v1/gateway/send-sms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': TEXTBEE_API_KEY },
    body: JSON.stringify({
      recipients: [`+91${to}`],
      message: `AquaPure: ${body}`,
      ...(TEXTBEE_DEVICE_ID && { deviceId: TEXTBEE_DEVICE_ID }),
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const reply = await response.json().catch(() => ({}));
  return response.ok && reply.data?.success !== false
    ? { status: 'accepted', provider: 'textbee', id: reply.data?.smsBatchId || null }
    : { status: 'failed', provider: 'textbee', reason: `HTTP ${response.status}` };
}

const settle = (promise) => promise.catch((error) => {
  console.error('Notification failed:', error.message);
  return { status: 'failed', reason: error.message.slice(0, 200) };
});

// Records the message with each provider's real answer. A notification problem
// must never undo the order or booking that triggered it.
export async function notify(db, { uid, title, body, type, reference, email, phone, name }) {
  try {
    const [push, mail, sms] = await Promise.all([
      settle(sendPush(db, uid, { title, body, data: { type, reference } })),
      settle(sendEmail({ to: email, name, title, body, reference })),
      settle(sendSms({ to: phone, body })),
    ]);
    await db.collection('notifications').add({
      uid, title, body, type, reference, read: false,
      delivery: { push, email: mail, sms },
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error('Could not record notification:', error);
  }
}

export function notifyOrder(db, order, title, body) {
  return notify(db, {
    uid: order.customerId, title, body, type: 'order', reference: order.orderId,
    email: order.customerEmail, phone: order.customerPhone, name: order.customerName,
  });
}

const rupees = (amount) => `Rs. ${amount.toLocaleString('en-IN')}`;

export function notifyOrderPlaced(db, order) {
  return notifyOrder(db, order, 'Order placed',
    `Order ${order.orderId} for ${rupees(order.total)} has been placed. ${order.paymentMethod === 'cod' ? 'Pay on delivery.' : 'Payment received.'}`);
}
