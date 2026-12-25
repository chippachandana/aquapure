import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, test } from 'node:test';
import { setDealerStatus, updateInventory } from '../server/admin.js';
import { claimDailyPost, pickProduct, reportDailyPost, requireAutomationKey } from '../server/automation.js';
import { actionHandler } from '../server/http.js';
import { cancelOwnOrder, changeOrderStatus, createOrder } from '../server/orders.js';
import { confirmCallback, reconcile, razorpayKeys, startPayment } from '../server/razorpay.js';
import { changeServiceStatus, createServiceRequest, serviceDate } from '../server/service.js';
import * as shared from '../shared/statuses.js';
import { fakeFirestore } from './fakeFirestore.js';

const CUSTOMER = { uid: 'cust1' };
const DEALER = { uid: 'deal1' };
const product = (extra) => ({ name: 'AquaPure Classic RO', category: 'RO', price: 8999, wholesalePrice: 7199, stock: 20, minimumBulkQuantity: 5, image: 'https://img/1.jpg', ...extra });
const code = (expected) => (error) => error.code === expected || assert.fail(`expected ${expected}, got ${error.code}: ${error.message}`);

let db;
const realFetch = globalThis.fetch;
beforeEach(() => {
  process.env.RAZORPAY_KEY_ID = 'rzp_test_unit';
  process.env.RAZORPAY_KEY_SECRET = 'unit-secret';
  db = fakeFirestore({
    'users/cust1': { role: 'customer', status: 'pending', name: 'Asha' },
    'users/cust2': { role: 'customer', status: 'active', name: 'Ravi' },
    'users/deal1': { role: 'dealer', status: 'approved', name: 'Dealer One' },
    'users/deal2': { role: 'dealer', status: 'pending', name: 'Dealer Two' },
    'users/deal3': { role: 'dealer', status: 'rejected', name: 'Dealer Three' },
    'products/WP001': product(),
    'products/WP002': product({ name: 'AquaPure Plus RO', price: 9999, wholesalePrice: 7999, stock: 3 }),
  });
});
afterEach(() => { globalThis.fetch = realFetch; });

const orderBody = (extra) => ({
  requestId: 'request-0000000001',
  items: [{ productId: 'WP001', quantity: 2 }],
  contact: { name: 'Asha K', email: 'asha@example.com', phone: '+91 98765 43210' },
  address: { line1: '12 Lake Road', area: 'Saidapet', city: 'Chennai', state: 'Tamil Nadu', pincode: '600015', latitude: 13.02, longitude: 80.22 },
  paymentMethod: 'cod',
  ...extra,
});

test('COD order uses server prices, reserves stock and stores the same ID', async () => {
  const body = orderBody({ total: 1, items: [{ productId: 'WP001', quantity: 2, unitPrice: 1, price: 1 }] });
  const { order, created } = await createOrder(db, CUSTOMER, body);
  assert.equal(created, true);
  assert.equal(order.total, 17998);
  assert.equal(order.orderType, 'retail');
  assert.equal(order.customerPhone, '9876543210');
  assert.match(order.orderId, /^AQP-[2-9A-HJ-NP-Z]{10}$/);
  assert.equal(db.read(`orders/${order.orderId}`).orderId, order.orderId);
  assert.equal(db.read('products/WP001').stock, 18);
});

test('repeating a request, even concurrently, creates one order', async () => {
  const results = await Promise.all([1, 2, 3].map(() => createOrder(db, CUSTOMER, orderBody())));
  assert.equal(new Set(results.map((r) => r.order.orderId)).size, 1);
  assert.equal(results.filter((r) => r.created).length, 1);
  assert.equal(db.count('orders/'), 1);
  assert.equal(db.read('products/WP001').stock, 18);
});

test('two users with the same request ID get different orders', async () => {
  const a = await createOrder(db, CUSTOMER, orderBody());
  const b = await createOrder(db, { uid: 'cust2' }, orderBody());
  assert.notEqual(a.order.orderId, b.order.orderId);
});

test('stock limits hold, including split duplicate lines, and nothing is written', async () => {
  const items = [{ productId: 'WP002', quantity: 2 }, { productId: 'WP002', quantity: 2 }];
  await assert.rejects(createOrder(db, CUSTOMER, orderBody({ items })), code('insufficient-stock'));
  assert.equal(db.count('orders/'), 0);
  assert.equal(db.read('products/WP002').stock, 3);
});

test('invalid quantities and addresses are rejected', async () => {
  for (const quantity of [0, -1, 1.5, '2', 1001]) {
    await assert.rejects(createOrder(db, CUSTOMER, orderBody({ items: [{ productId: 'WP001', quantity }] })), code('invalid-input'));
  }
  await assert.rejects(createOrder(db, CUSTOMER, orderBody({ items: [] })), code('invalid-input'));
  await assert.rejects(createOrder(db, CUSTOMER, orderBody({ address: { ...orderBody().address, pincode: '0123' } })), code('invalid-input'));
  await assert.rejects(createOrder(db, CUSTOMER, orderBody({ contact: { ...orderBody().contact, phone: '12345' } })), code('invalid-input'));
});

test('only approved dealers get wholesale prices, with the bulk minimum enforced', async () => {
  const bulk = orderBody({ items: [{ productId: 'WP001', quantity: 5 }] });
  const { order } = await createOrder(db, DEALER, bulk);
  assert.equal(order.orderType, 'wholesale');
  assert.equal(order.total, 5 * 7199);
  await assert.rejects(createOrder(db, DEALER, orderBody({ requestId: 'request-0000000002' })), code('below-minimum'));
  await assert.rejects(createOrder(db, { uid: 'deal2' }, bulk), code('dealer-not-approved'));
  await assert.rejects(createOrder(db, { uid: 'deal3' }, bulk), code('dealer-not-approved'));
  const retail = await createOrder(db, CUSTOMER, { ...bulk, orderType: 'wholesale', role: 'dealer' });
  assert.equal(retail.order.total, 5 * 8999);
});

test('order status follows the allowed path and COD is paid on delivery', async () => {
  const { order } = await createOrder(db, CUSTOMER, orderBody());
  await assert.rejects(changeOrderStatus(db, order.orderId, 'delivered'), code('invalid-transition'));
  for (const status of ['confirmed', 'packed', 'shipped', 'delivered']) await changeOrderStatus(db, order.orderId, status);
  const saved = db.read(`orders/${order.orderId}`);
  assert.equal(saved.paymentStatus, 'paid');
  assert.equal(saved.statusHistory.length, 5);
  await assert.rejects(changeOrderStatus(db, order.orderId, 'cancelled'), code('invalid-transition'));
});

test('cancelling returns stock once and only the owner can do it', async () => {
  const { order } = await createOrder(db, CUSTOMER, orderBody());
  await assert.rejects(cancelOwnOrder(db, { uid: 'cust2' }, order.orderId), code('not-found'));
  await cancelOwnOrder(db, CUSTOMER, order.orderId);
  assert.equal(db.read('products/WP001').stock, 20);
  await assert.rejects(cancelOwnOrder(db, CUSTOMER, order.orderId), code('not-cancellable'));
  assert.equal(db.read('products/WP001').stock, 20);
});

function mockRazorpay(payment) {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push(`${options.method} ${new URL(url).pathname}`);
    const reply = url.endsWith('/orders') ? { id: 'order_rzp1' }
      : url.endsWith('/capture') ? { ...payment, status: 'captured' }
      : url.endsWith('/payments') ? { items: [payment] } : payment;
    return new Response(JSON.stringify(reply), { status: 200 });
  };
  return calls;
}
const sign = (paymentId, secret = 'unit-secret') => createHmac('sha256', secret).update(`order_rzp1|${paymentId}`).digest('hex');
async function onlineOrder(payment) {
  const calls = mockRazorpay(payment);
  const { order } = await createOrder(db, CUSTOMER, orderBody({ paymentMethod: 'razorpay' }));
  const checkout = await startPayment(db, order);
  return { calls, checkout, load: () => db.read(`orders/${order.orderId}`) };
}
const goodPayment = { id: 'pay_1', order_id: 'order_rzp1', amount: 1799800, currency: 'INR', status: 'authorized', method: 'card' };

test('Razorpay order stays unpaid until a genuine signature arrives', async () => {
  const { load, checkout, calls } = await onlineOrder(goodPayment);
  assert.equal(checkout.amount, 1799800);
  assert.equal(JSON.stringify(checkout).includes('unit-secret'), false);
  assert.equal(load().orderStatus, 'awaiting_payment');
  const forged = { razorpay_payment_id: 'pay_1', razorpay_signature: sign('pay_1', 'wrong') };
  await assert.rejects(confirmCallback(db, load(), forged), code('bad-signature'));
  await assert.rejects(confirmCallback(db, load(), {}), code('bad-signature'));
  assert.equal(load().paymentStatus, 'pending');

  const genuine = { razorpay_payment_id: 'pay_1', razorpay_signature: sign('pay_1') };
  assert.equal((await confirmCallback(db, load(), genuine)).changed, true);
  assert.equal(load().paymentStatus, 'paid');
  assert.equal(load().orderStatus, 'placed');
  assert.equal(load().razorpay.orderId, 'order_rzp1');
  assert.ok(calls.includes('POST /v1/payments/pay_1/capture'));
  assert.equal((await confirmCallback(db, load(), genuine)).changed, false);
});

test('a payment for the wrong amount or a failed payment never marks the order paid', async () => {
  const wrong = await onlineOrder({ ...goodPayment, amount: 100 });
  await assert.rejects(confirmCallback(db, wrong.load(), { razorpay_payment_id: 'pay_1', razorpay_signature: sign('pay_1') }), code('payment-mismatch'));
  mockRazorpay({ ...goodPayment, status: 'failed' });
  assert.equal((await reconcile(db, wrong.load())).changed, false);
  assert.equal(wrong.load().paymentStatus, 'pending');
});

test('reconcile recovers a payment whose callback was lost', async () => {
  const { load } = await onlineOrder(goodPayment);
  assert.equal((await reconcile(db, load())).changed, true);
  assert.equal(load().paymentStatus, 'paid');
});

test('paying after cancelling is flagged for refund, not revived', async () => {
  const { load } = await onlineOrder(goodPayment);
  await cancelOwnOrder(db, CUSTOMER, load().orderId);
  await reconcile(db, load());
  assert.equal(load().orderStatus, 'cancelled');
  assert.equal(load().paymentStatus, 'refund_due');
});

test('live Razorpay keys are refused', () => {
  process.env.RAZORPAY_KEY_ID = 'rzp_live_x';
  assert.throws(razorpayKeys, code('payments-not-configured'));
});

test('dealer approval works only on dealer accounts', async () => {
  await setDealerStatus(db, 'deal2', 'approved');
  assert.equal(db.read('users/deal2').status, 'approved');
  await setDealerStatus(db, 'deal2', 'rejected', 'Missing GST');
  assert.equal(db.read('users/deal2').rejectionReason, 'Missing GST');
  await assert.rejects(setDealerStatus(db, 'cust1', 'approved'), code('not-found'));
});

test('inventory edits leave the image alone and reject bad prices', async () => {
  await updateInventory(db, 'WP001', { price: 9000, wholesalePrice: 7000, stock: 10 });
  assert.equal(db.read('products/WP001').image, 'https://img/1.jpg');
  await assert.rejects(updateInventory(db, 'WP001', { price: 9000, wholesalePrice: 9500, stock: 1 }), code('invalid-input'));
});

test('service booking validates, avoids duplicates and follows its status path', async () => {
  const now = new Date('2026-12-25T10:00:00Z');
  assert.equal(serviceDate('2026-12-26', now), '2026-12-26');
  for (const bad of ['2026-12-25', '2027-04-01', '2026-02-30', 'soon']) assert.throws(() => serviceDate(bad, now), code('invalid-input'));

  const { contact, address, requestId } = orderBody();
  const tomorrow = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  const body = { requestId, contact, address, serviceType: 'Repair', productName: 'AquaPure Classic RO', issue: 'Water is leaking', preferredDate: tomorrow };
  const first = await createServiceRequest(db, CUSTOMER, body);
  assert.equal((await createServiceRequest(db, CUSTOMER, body)).created, false);
  const id = first.request.requestId;
  await assert.rejects(changeServiceStatus(db, id, 'completed'), code('invalid-transition'));
  for (const status of ['scheduled', 'in_progress', 'completed']) await changeServiceStatus(db, id, status);
  assert.equal(db.read(`serviceRequests/${id}`).status, 'completed');
});

test('Instagram: one claim per day, retry after failure, no retry once publishing began', async () => {
  const now = new Date('2026-12-25T04:30:00Z');
  const first = await claimDailyPost(db, { publish: true }, now);
  assert.equal(first.proceed, true);
  assert.equal(first.postId, '2026-12-25');
  assert.equal((await claimDailyPost(db, { publish: true }, now)).proceed, false);
  await reportDailyPost(db, { postId: first.postId, status: 'failed', error: 'quota' });
  const retry = await claimDailyPost(db, { publish: true }, now);
  assert.equal(retry.proceed, true);
  assert.equal(retry.product.id, first.product.id);
  await reportDailyPost(db, { postId: first.postId, status: 'publishing' });
  assert.equal((await reportDailyPost(db, { postId: first.postId, status: 'failed' })).status, 'needs_review');
  assert.equal((await claimDailyPost(db, { publish: true }, now)).proceed, false);
  const dry = await claimDailyPost(db, { publish: false }, now);
  assert.match(dry.postId, /^dryrun-/);
});

test('Instagram: products rotate and out-of-stock ones are skipped', () => {
  const products = [{ id: 'A', stock: 1 }, { id: 'B', stock: 1 }, { id: 'C', stock: 0 }];
  const posts = [{ status: 'published', productId: 'A', date: '2026-12-24' }];
  assert.equal(pickProduct(products, posts).id, 'B');
  assert.equal(pickProduct(products, [...posts, { status: 'published', productId: 'B', date: '2026-12-25' }]).id, 'A');
});

test('automation key is required', () => {
  process.env.AUTOMATION_KEY = 'k'.repeat(32);
  assert.throws(() => requireAutomationKey({ headers: {} }), code('unauthenticated'));
  requireAutomationKey({ headers: { 'x-automation-key': 'k'.repeat(32) } });
});

test('unknown actions, including prototype names, are rejected', async () => {
  const handler = actionHandler(async () => ({}), { ping: () => ({ ok: true }) });
  const call = async (body, method = 'POST') => {
    const res = { setHeader() {}, status(value) { this.code = value; return this; }, json(value) { this.body = value; } };
    await handler({ method, body, headers: {} }, res);
    return res.code;
  };
  assert.equal(await call({ action: 'ping' }), 200);
  assert.equal(await call({ action: 'constructor' }), 400);
  assert.equal(await call({ action: 'ping' }, 'GET'), 405);
});

test('mobile app uses the same status labels and service types', async () => {
  const source = readFileSync(new URL('../../mobile-app/constants/statuses.js', import.meta.url), 'utf8');
  const mobile = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  for (const name of ['ORDER_STATUS', 'PAYMENT_STATUS', 'SERVICE_STATUS', 'SERVICE_TYPES']) {
    assert.deepEqual(mobile[name], shared[name], name);
  }
});
