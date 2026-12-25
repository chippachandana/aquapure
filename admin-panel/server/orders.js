import { FieldValue } from 'firebase-admin/firestore';
import { ORDER_STATUS, ORDER_TRANSITIONS } from '../shared/statuses.js';
import { HttpError } from './errors.js';
import * as validate from './validate.js';

const historyEntry = (status) => ({ status, at: new Date() });

// Which price list a signed-in user may order from. Never trusts the client.
export function orderTypeFor(profile) {
  if (profile?.role === 'customer') return 'retail';
  if (profile?.role === 'dealer') {
    if (profile.status === 'approved') return 'wholesale';
    throw new HttpError(403, 'dealer-not-approved', 'Your dealer account must be approved before you can order.');
  }
  throw new HttpError(403, 'not-allowed', 'This account cannot place orders.');
}

export function priceLine(product, productId, quantity, orderType) {
  if (!product) throw new HttpError(409, 'product-unavailable', 'A product in your cart is no longer available.');
  const unitPrice = orderType === 'wholesale' ? product.wholesalePrice : product.price;
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    throw new HttpError(409, 'product-unavailable', `${product.name} cannot be ordered right now.`);
  }
  const minimum = orderType === 'wholesale' ? product.minimumBulkQuantity || 1 : 1;
  if (quantity < minimum) {
    throw new HttpError(409, 'below-minimum', `${product.name} has a minimum bulk quantity of ${minimum}.`);
  }
  if (!Number.isInteger(product.stock) || product.stock < quantity) {
    throw new HttpError(409, 'insufficient-stock', `Only ${Math.max(0, product.stock || 0)} of ${product.name} left in stock.`);
  }
  return {
    productId,
    name: product.name,
    category: product.category || '',
    image: product.image || null,
    unitPrice,
    quantity,
    lineTotal: unitPrice * quantity,
  };
}

// Prices the cart, reserves stock and writes the order in one transaction.
export async function createOrder(db, caller, body) {
  const request = validate.requestId(body.requestId);
  const lines = validate.items(body.items);
  const contact = {
    name: validate.text(body.contact?.name, 'Full name', { min: 2, max: 80 }),
    email: validate.email(body.contact?.email),
    phone: validate.phone(body.contact?.phone),
  };
  const address = validate.address(body.address);
  const paymentMethod = body.paymentMethod;
  if (!['cod', 'razorpay'].includes(paymentMethod)) {
    throw new HttpError(400, 'invalid-input', 'Choose a payment method.');
  }

  const orderId = validate.stableId('AQP-', caller.uid, request);
  const orderRef = db.collection('orders').doc(orderId);
  const userRef = db.collection('users').doc(caller.uid);
  const productRefs = lines.map((line) => db.collection('products').doc(line.productId));

  return db.runTransaction(async (tx) => {
    const [orderSnap, userSnap, ...productSnaps] = await tx.getAll(orderRef, userRef, ...productRefs);
    if (orderSnap.exists) return { order: orderSnap.data(), created: false };

    const orderType = orderTypeFor(userSnap.data());
    const items = lines.map((line, index) =>
      priceLine(productSnaps[index].data(), line.productId, line.quantity, orderType));
    const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const orderStatus = paymentMethod === 'cod' ? 'placed' : 'awaiting_payment';

    const order = {
      orderId,
      orderType,
      customerId: caller.uid,
      customerName: contact.name,
      customerEmail: contact.email,
      customerPhone: contact.phone,
      items,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: total,
      deliveryCharge: 0,
      total,
      currency: 'INR',
      address,
      paymentMethod,
      paymentStatus: 'pending',
      orderStatus,
      statusHistory: [historyEntry(orderStatus)],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    items.forEach((item, index) =>
      tx.update(productRefs[index], { stock: productSnaps[index].data().stock - item.quantity }));
    tx.set(orderRef, order);
    return { order, created: true };
  });
}

// Applies one status change; cancelling returns the reserved stock.
export async function changeOrderStatus(db, orderId, nextStatus, authorize = () => {}) {
  if (!Object.hasOwn(ORDER_STATUS, nextStatus)) throw new HttpError(400, 'invalid-input', 'Unknown order status.');
  const orderRef = db.collection('orders').doc(validate.docId(orderId, 'order'));

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) throw new HttpError(404, 'not-found', 'Order not found.');
    const order = snap.data();
    authorize(order);
    if (!ORDER_TRANSITIONS[order.orderStatus].includes(nextStatus)) {
      throw new HttpError(409, 'invalid-transition',
        `An order that is ${ORDER_STATUS[order.orderStatus]} cannot become ${ORDER_STATUS[nextStatus]}.`);
    }

    const changes = {
      orderStatus: nextStatus,
      statusHistory: [...order.statusHistory, historyEntry(nextStatus)],
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (nextStatus === 'cancelled') {
      const refs = order.items.map((item) => db.collection('products').doc(item.productId));
      const products = await tx.getAll(...refs);
      products.forEach((product, index) => {
        if (product.exists) tx.update(refs[index], { stock: product.data().stock + order.items[index].quantity });
      });
      if (order.paymentStatus === 'paid') changes.paymentStatus = 'refund_due';
    }
    // Cash is collected on delivery.
    if (nextStatus === 'delivered' && order.paymentMethod === 'cod') changes.paymentStatus = 'paid';

    tx.update(orderRef, changes);
    return { ...order, ...changes };
  });
}

export function cancelOwnOrder(db, caller, orderId) {
  return changeOrderStatus(db, orderId, 'cancelled', (order) => {
    if (order.customerId !== caller.uid) throw new HttpError(404, 'not-found', 'Order not found.');
    const cancellable = order.orderStatus === 'awaiting_payment'
      || (order.orderStatus === 'placed' && order.paymentMethod === 'cod');
    if (!cancellable) {
      throw new HttpError(409, 'not-cancellable', 'This order can no longer be cancelled in the app. Please contact support.');
    }
  });
}

// Called only after the payment has been confirmed with Razorpay.
export async function markOrderPaid(db, orderId, payment) {
  const orderRef = db.collection('orders').doc(orderId);
  return db.runTransaction(async (tx) => {
    const order = (await tx.get(orderRef)).data();
    if (order.paymentStatus === 'paid' || order.paymentStatus === 'refund_due') return { order, changed: false };
    const changes = {
      paymentStatus: order.orderStatus === 'cancelled' ? 'refund_due' : 'paid',
      'razorpay.paymentId': payment.id,
      'razorpay.method': payment.method || null,
      paidAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (order.orderStatus === 'awaiting_payment') {
      changes.orderStatus = 'placed';
      changes.statusHistory = [...order.statusHistory, historyEntry('placed')];
    }
    tx.update(orderRef, changes);
    return { order: { ...order, ...changes }, changed: true };
  });
}
