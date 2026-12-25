import React, { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Text, TouchableOpacity } from 'react-native';
import AddressForm from '../components/AddressForm';
import { Button, Card, Field, Notice, Row, Screen } from '../components/ui';
import { callApi, newRequestId } from '../services/api';
import { makeStyles } from '../theme';
import { rupees } from '../utils/format';
import { addressErrors, cleanPhone, contactErrors, emptyAddress, trimAddress } from '../utils/validation';

const METHODS = [
  { id: 'razorpay', title: 'Pay online (Razorpay)', text: 'Card, UPI or netbanking. Test mode, no real money.' },
  { id: 'cod', title: 'Cash on Delivery', text: 'Pay when your order arrives.' },
];

export default function CheckoutScreen({ profile, summary, isDealer, onBack, onPlaced }) {
  const styles = useStyles();
  const [contact, setContact] = useState({ name: profile.name || '', email: profile.email || '', phone: profile.phone || '' });
  const [address, setAddress] = useState({ ...emptyAddress, ...profile.address });
  const [method, setMethod] = useState('razorpay');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const attempt = useRef({ id: '', content: '' });

  const field = (key) => ({ value: contact[key], error: errors[key], onChangeText: (text) => setContact({ ...contact, [key]: text }) });

  const placeOrder = async () => {
    if (sending.current) return; // a second tap before the button disables
    const found = { ...contactErrors(contact), ...addressErrors(address) };
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage('Please correct the highlighted fields.');
      return;
    }
    const order = {
      items: summary.items.map((item) => ({ productId: item.id, quantity: item.quantity })),
      contact: { name: contact.name.trim(), email: contact.email.trim(), phone: cleanPhone(contact.phone) },
      address: trimAddress(address),
      paymentMethod: method,
    };
    // Retrying the same order reuses its ID, so a lost reply cannot create a second order.
    const content = JSON.stringify(order);
    if (attempt.current.content !== content) attempt.current = { id: newRequestId(), content };

    sending.current = true;
    setBusy(true);
    setMessage('');
    try {
      const result = await callApi('orders', 'create', { ...order, requestId: attempt.current.id });
      onPlaced(result.orderId, result.payment);
    } catch (error) {
      if (error.answered) attempt.current = { id: '', content: '' };
      setMessage(error.message);
      Alert.alert('Order not placed', error.message);
      setBusy(false);
      sending.current = false;
    }
  };

  return (
    <Screen title={isDealer ? 'Bulk Checkout' : 'Checkout'} onBack={busy ? undefined : onBack}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card title="Contact details">
            <Field label="Full name" autoComplete="name" maxLength={80} {...field('name')} />
            <Field label="Email address" keyboardType="email-address" autoCapitalize="none" {...field('email')} />
            <Field label="Mobile number" keyboardType="phone-pad" placeholder="10-digit number" maxLength={15} {...field('phone')} />
          </Card>
          <Card title="Delivery address"><AddressForm value={address} onChange={setAddress} errors={errors} /></Card>
          <Card title="Payment method">
            {METHODS.map((item) => (
              <TouchableOpacity key={item.id} style={[styles.method, method === item.id && styles.selected]} onPress={() => setMethod(item.id)}
                accessibilityRole="radio" accessibilityState={{ checked: method === item.id }}>
                <Text style={styles.methodTitle}>{method === item.id ? '◉' : '○'}  {item.title}</Text>
                <Text style={styles.methodText}>{item.text}</Text>
              </TouchableOpacity>
            ))}
          </Card>
          <Card title="Order summary">
            {summary.items.map((item) => <Row key={item.id} label={`${item.name} × ${item.quantity}`} value={rupees(item.lineTotal)} />)}
            <Row label="Delivery" value="FREE" />
            <Row strong label="Total" value={rupees(summary.total)} />
          </Card>
          {message ? <Notice tone="danger">{message}</Notice> : null}
          <Button loading={busy} disabled={!summary.valid} onPress={placeOrder}
            label={method === 'cod' ? `Place Order • ${rupees(summary.total)}` : `Continue to Pay ${rupees(summary.total)}`} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  content: { padding: 14, paddingBottom: 50 },
  method: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 14, marginBottom: 10 },
  selected: { borderColor: c.primary, backgroundColor: c.soft },
  methodTitle: { color: c.text, fontWeight: 'bold', fontSize: 15 },
  methodText: { color: c.muted, marginTop: 4, marginLeft: 24 },
}));
