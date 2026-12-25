import { db } from '../server/firebase.js';
import { HttpError } from '../server/errors.js';
import { actionHandler, requireUser } from '../server/http.js';
import { notifyOrderPlaced } from '../server/notify.js';
import { confirmCallback, reconcile, startPayment } from '../server/razorpay.js';
import { docId } from '../server/validate.js';

async function loadOrder(store, orderId) {
  const snap = await store.collection('orders').doc(docId(orderId, 'order')).get();
  if (!snap.exists) throw new HttpError(404, 'not-found', 'Order not found.');
  return snap.data();
}

async function ownOrder(store, caller, orderId) {
  const order = await loadOrder(store, orderId);
  if (order.customerId !== caller.uid) throw new HttpError(404, 'not-found', 'Order not found.');
  return order;
}

const appActions = actionHandler(requireUser, {
  async start(caller, body) {
    const store = db();
    const order = await ownOrder(store, caller, body.orderId);
    return { orderId: order.orderId, payment: await startPayment(store, order) };
  },
  async sync(caller, body) {
    const store = db();
    const { order, changed } = await reconcile(store, await ownOrder(store, caller, body.orderId));
    if (changed && order.paymentStatus === 'paid') await notifyOrderPlaced(store, order);
    return { orderId: order.orderId, paymentStatus: order.paymentStatus, orderStatus: order.orderStatus };
  },
});

function resultPage(success) {
  const message = success ? 'Payment verified' : 'Payment was not completed';
  return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>AquaPure</title>
<body style="font-family:sans-serif;display:grid;place-items:center;height:90vh;color:#075985"><h2>${message}</h2>
<script>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'payment',success:${success}}))</script>`;
}

// Razorpay posts the browser here after checkout. There is no user token on this
// request: the HMAC signature is what proves it is genuine.
async function callback(req, res) {
  let success = false;
  try {
    const store = db();
    const order = await loadOrder(store, req.query.order);
    const { order: settled, changed } = await confirmCallback(store, order, req.body || {});
    success = settled.paymentStatus === 'paid';
    if (changed && success) await notifyOrderPlaced(store, settled);
  } catch (error) {
    console.error('Payment callback:', error.code || error.message);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(resultPage(success));
}

export default function handler(req, res) {
  return req.method === 'POST' && req.query?.order ? callback(req, res) : appActions(req, res);
}
