export const rupees = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
export const formatDate = (timestamp) =>
  timestamp?.toDate?.().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) ?? '-';
export const formatAddress = (address) =>
  [address?.line1, address?.area, address?.city, address?.state, address?.pincode].filter(Boolean).join(', ');
export const matches = (search, ...values) => {
  const text = values.join(' ').toLowerCase();
  return search.trim().toLowerCase().split(/\s+/).every((word) => text.includes(word));
};
