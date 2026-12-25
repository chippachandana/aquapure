import { db } from '../server/firebase.js';
import { actionHandler, requireUser } from '../server/http.js';
import { notify } from '../server/notify.js';
import { createServiceRequest } from '../server/service.js';

export default actionHandler(requireUser, {
  async create(caller, body) {
    const store = db();
    const { request, created } = await createServiceRequest(store, caller, body);
    if (created) {
      await notify(store, {
        uid: caller.uid, type: 'service', reference: request.requestId, title: 'Service booked',
        body: `${request.serviceType} request ${request.requestId} received for ${request.preferredDate}.`,
        email: request.customerEmail, phone: request.customerPhone, name: request.customerName,
      });
    }
    return { requestId: request.requestId, status: request.status };
  },
});
