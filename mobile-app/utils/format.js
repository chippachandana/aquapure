export const rupees = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

export function formatDate(timestamp, withTime = true) {
  const date = timestamp?.toDate?.();
  if (!date) return 'Just now';
  return date.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime && { hour: 'numeric', minute: '2-digit' }),
  });
}

export const formatAddress = (address) =>
  [address?.line1, address?.area, address?.city, address?.state, address?.pincode].filter(Boolean).join(', ');

export const newestFirst = (a, b) =>
  (b.createdAt?.toMillis?.() ?? Infinity) - (a.createdAt?.toMillis?.() ?? Infinity) || 0;
