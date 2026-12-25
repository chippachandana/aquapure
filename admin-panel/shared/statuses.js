// Single source of truth for status values used by the server and admin panel.
// mobile-app/constants/statuses.js mirrors the labels (checked by a test).

export const ORDER_STATUS = {
  awaiting_payment: 'Awaiting payment',
  placed: 'Placed',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ORDER_TRANSITIONS = {
  awaiting_payment: ['cancelled'],
  placed: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const PAYMENT_STATUS = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refund_due: 'Refund due',
};

export const SERVICE_STATUS = {
  requested: 'Requested',
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const SERVICE_TRANSITIONS = {
  requested: ['scheduled', 'cancelled'],
  scheduled: ['in_progress', 'cancelled'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
};

export const SERVICE_TYPES = [
  'Installation',
  'Repair',
  'Filter Replacement',
  'Annual Maintenance (AMC)',
  'Water Quality Check',
];

export const DEALER_STATUS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};
