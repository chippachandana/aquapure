// Friendly checks before sending. The server repeats every one of them.
export const cleanPhone = (value) => String(value || '').replace(/[\s-]/g, '').replace(/^(\+91|0)/, '');

export function contactErrors({ name, email, phone }) {
  const errors = {};
  if ((name || '').trim().length < 2) errors.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim())) errors.email = 'Enter a valid email address.';
  if (!/^[6-9]\d{9}$/.test(cleanPhone(phone))) errors.phone = 'Enter a valid 10-digit mobile number.';
  return errors;
}

export function addressErrors(address) {
  const errors = {};
  if (!address.line1?.trim()) errors.line1 = 'Enter your house number and street.';
  if (!address.area?.trim()) errors.area = 'Enter your area.';
  if (!address.city?.trim()) errors.city = 'Enter your city.';
  if (!address.state?.trim()) errors.state = 'Enter your state.';
  if (!/^[1-9]\d{5}$/.test(String(address.pincode || '').trim())) errors.pincode = 'Enter a valid 6-digit PIN code.';
  return errors;
}

export const emptyAddress = { line1: '', area: '', city: '', state: '', pincode: '', latitude: null, longitude: null };

export function trimAddress(address) {
  const text = (key) => String(address[key] || '').trim();
  return {
    line1: text('line1'), area: text('area'), city: text('city'), state: text('state'), pincode: text('pincode'),
    latitude: address.latitude ?? null, longitude: address.longitude ?? null,
  };
}
