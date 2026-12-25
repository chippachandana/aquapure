import React, { useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import AddressForm from '../components/AddressForm';
import StatusTimeline from '../components/StatusTimeline';
import { Badge, Button, Card, Chip, Empty, Field, Notice, Row, Screen } from '../components/ui';
import { SERVICE_STATUS, SERVICE_TYPES } from '../constants/statuses';
import { callApi, newRequestId } from '../services/api';
import { makeStyles } from '../theme';
import { formatAddress } from '../utils/format';
import { addressErrors, cleanPhone, contactErrors, emptyAddress, trimAddress } from '../utils/validation';

// The next 14 days in Indian time, starting tomorrow.
function upcomingDates() {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(Date.now() + (index + 1) * 864e5);
    return { value: iso.format(date), label: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }) };
  });
}

function BookingForm({ profile, orders, onBooked }) {
  const styles = useStyles();
  const dates = useMemo(upcomingDates, []);
  const owned = useMemo(() => [...new Set(orders.filter((order) => order.orderStatus !== 'cancelled')
    .flatMap((order) => order.items.map((item) => item.name)))].slice(0, 8), [orders]);
  const [form, setForm] = useState({
    serviceType: '', productName: owned[0] || '', issue: '', preferredDate: '',
    name: profile.name || '', email: profile.email || '', phone: profile.phone || '',
  });
  const [address, setAddress] = useState({ ...emptyAddress, ...profile.address });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const requestId = useRef(newRequestId());
  const set = (key) => (value) => setForm({ ...form, [key]: value });
  const field = (key) => ({ value: form[key], error: errors[key], onChangeText: set(key) });

  const submit = async () => {
    if (sending.current) return;
    const found = { ...contactErrors(form), ...addressErrors(address) };
    if (!form.serviceType) found.serviceType = 'Choose a service type.';
    if (!form.preferredDate) found.preferredDate = 'Choose a date.';
    if (!form.productName.trim()) found.productName = 'Enter your purifier model.';
    if (form.issue.trim().length < 5) found.issue = 'Describe the problem in a few words.';
    setErrors(found);
    if (Object.keys(found).length) return;
    sending.current = true;
    setBusy(true);
    try {
      const result = await callApi('service', 'create', {
        requestId: requestId.current, serviceType: form.serviceType, productName: form.productName.trim(), issue: form.issue.trim(),
        preferredDate: form.preferredDate, address: trimAddress(address),
        contact: { name: form.name.trim(), email: form.email.trim(), phone: cleanPhone(form.phone) },
      });
      onBooked(result.requestId);
    } catch (error) {
      Alert.alert('Service not booked', error.message);
      setBusy(false);
      sending.current = false;
    }
  };

  return (
    <>
      <Card title="What do you need?">
        <View style={styles.chips}>{SERVICE_TYPES.map((type) => <Chip key={type} label={type} selected={form.serviceType === type} onPress={() => set('serviceType')(type)} />)}</View>
        {errors.serviceType ? <Text style={styles.error}>{errors.serviceType}</Text> : null}
        {owned.length ? <View style={styles.chips}>{owned.map((name) => <Chip key={name} label={name} selected={form.productName === name} onPress={() => set('productName')(name)} />)}</View> : null}
        <Field label="Purifier model" placeholder="AquaPure Classic RO" maxLength={120} {...field('productName')} />
        <Field label="Describe the issue" placeholder="Water flow is slow since last week" multiline maxLength={1000} {...field('issue')} />
      </Card>
      <Card title="Preferred date">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
          {dates.map((date) => <Chip key={date.value} label={date.label} selected={form.preferredDate === date.value} onPress={() => set('preferredDate')(date.value)} />)}
        </ScrollView>
        {errors.preferredDate ? <Text style={styles.error}>{errors.preferredDate}</Text> : null}
      </Card>
      <Card title="Contact details">
        <Field label="Full name" maxLength={80} {...field('name')} />
        <Field label="Email address" keyboardType="email-address" autoCapitalize="none" {...field('email')} />
        <Field label="Mobile number" keyboardType="phone-pad" maxLength={15} {...field('phone')} />
      </Card>
      <Card title="Service address"><AddressForm value={address} onChange={setAddress} errors={errors} /></Card>
      {Object.keys(errors).length ? <Notice tone="danger">Please correct the highlighted fields.</Notice> : null}
      <Button label="Book Service" onPress={submit} loading={busy} />
    </>
  );
}

export default function ServiceScreen({ profile, requests, loading, error, orders, onBack }) {
  const styles = useStyles();
  const [tab, setTab] = useState('book');
  const [booked, setBooked] = useState('');
  return (
    <Screen title="Service" onBack={onBack}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.chips}>
            <Chip label="Book a service" selected={tab === 'book'} onPress={() => { setTab('book'); setBooked(''); }} />
            <Chip label={`My requests (${requests.length})`} selected={tab === 'history'} onPress={() => setTab('history')} />
          </View>
          {tab === 'book' ? (
            <BookingForm profile={profile} orders={orders} onBooked={(id) => { setBooked(id); setTab('history'); }} />
          ) : (
            <>
              {booked ? <Notice tone="success">Service booked. Your request ID is {booked}.</Notice> : null}
              {error ? <Notice tone="danger">{error}</Notice> : null}
              {requests.length === 0 ? <Empty loading={loading} icon="🔧" title="No service requests yet" /> : null}
              {requests.map((request) => (
                <Card key={request.id}>
                  <View style={styles.row}>
                    <Text style={styles.id} selectable>{request.requestId}</Text>
                    <Badge status={request.status} label={SERVICE_STATUS[request.status]} />
                  </View>
                  <Row label="Service" value={request.serviceType} />
                  <Row label="Product" value={request.productName} />
                  <Row label="Preferred date" value={request.preferredDate} />
                  <Row label="Address" value={formatAddress(request.address)} />
                  <Text style={styles.issue}>{request.issue}</Text>
                  <StatusTimeline history={request.statusHistory} labels={SERVICE_STATUS} />
                </Card>
              ))}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  content: { padding: 14, paddingBottom: 50 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  dates: { gap: 8, paddingBottom: 6 },
  error: { color: c.danger, fontSize: 12, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  id: { color: c.accent, fontWeight: 'bold', fontSize: 16 },
  issue: { color: c.text, marginVertical: 10, lineHeight: 20 },
}));
