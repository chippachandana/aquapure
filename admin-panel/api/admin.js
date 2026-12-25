import { ORDER_STATUS, SERVICE_STATUS } from '../shared/statuses.js';
import { setDealerStatus, updateInventory } from '../server/admin.js';
import { db } from '../server/firebase.js';
import { actionHandler, requireAdmin } from '../server/http.js';
import { notify, notifyOrder } from '../server/notify.js';
import { changeOrderStatus } from '../server/orders.js';
import { changeServiceStatus } from '../server/service.js';

export default actionHandler(requireAdmin, {
  async orderStatus(_caller, body) {
    const store = db();
    const order = await changeOrderStatus(store, body.orderId, body.status);
    const label = ORDER_STATUS[order.orderStatus];
    await notifyOrder(store, order, `Order ${label.toLowerCase()}`, `Order ${order.orderId} is now: ${label}.`);
    return { orderId: order.orderId, orderStatus: order.orderStatus };
  },

  async serviceStatus(_caller, body) {
    const store = db();
    const request = await changeServiceStatus(store, body.requestId, body.status);
    const label = SERVICE_STATUS[request.status];
    await notify(store, {
      uid: request.customerId, type: 'service', reference: request.requestId,
      title: `Service ${label.toLowerCase()}`, body: `Service request ${request.requestId} is now: ${label}.`,
      email: request.customerEmail, phone: request.customerPhone, name: request.customerName,
    });
    return { requestId: request.requestId, status: request.status };
  },

  async dealerStatus(_caller, body) {
    const store = db();
    const dealer = await setDealerStatus(store, body.uid, body.status, body.reason);
    await notify(store, {
      uid: body.uid, type: 'dealer', reference: body.uid, title: `Dealer account ${dealer.status}`,
      body: dealer.status === 'approved'
        ? 'Your dealer account is approved. Wholesale prices are now available.'
        : 'Your dealer application was not approved.',
      email: dealer.email, phone: dealer.phone, name: dealer.name,
    });
    return { uid: body.uid, status: dealer.status };
  },

  updateInventory: (_caller, body) => updateInventory(db(), body.productId, body),
});
