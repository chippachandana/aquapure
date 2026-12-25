// Mirrors admin-panel/shared/statuses.js. A server test fails if they drift apart.

export const ORDER_STATUS = {
  awaiting_payment: 'Awaiting payment',
  placed: 'Placed',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
};

export const PAYMENT_STATUS = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refund_due: 'Refund due'
};

export const SERVICE_STATUS = {
  requested: 'Requested',
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled'
};

export const SERVICE_TYPES = [
  'Installation',
  'Repair',
  'Filter Replacement',
  'Annual Maintenance (AMC)',
  'Water Quality Check'
];

