import { db } from '../server/firebase.js';
import { actionHandler, requireUser } from '../server/http.js';
import { notifyOrder, notifyOrderPlaced } from '../server/notify.js';
import { cancelOwnOrder, changeOrderStatus, createOrder } from '../server/orders.js';
import { razorpayKeys, startPayment } from '../server/razorpay.js';

export default actionHandler(requireUser, {
  async create(caller, body) {
    if (body.paymentMethod === 'razorpay') razorpayKeys(); // fail before reserving stock
    const store = db();
    const { order, created } = await createOrder(store, caller, body);
    if (order.paymentMethod === 'cod') {
      if (created) await notifyOrderPlaced(store, order);
      return { orderId: order.orderId, orderStatus: order.orderStatus };
    }
    if (order.orderStatus !== 'awaiting_payment') return { orderId: order.orderId, orderStatus: order.orderStatus };
    try {
      return { orderId: order.orderId, orderStatus: order.orderStatus, payment: await startPayment(store, order) };
    } catch (error) {
      if (created) await changeOrderStatus(store, order.orderId, 'cancelled'); // give the stock back
      throw error;
    }
  },

  async cancel(caller, body) {
    const store = db();
    const order = await cancelOwnOrder(store, caller, body.orderId);
    await notifyOrder(store, order, 'Order cancelled', `Order ${order.orderId} has been cancelled.`);
    return { orderId: order.orderId, orderStatus: order.orderStatus };
  },
});
