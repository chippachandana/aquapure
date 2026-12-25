import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import ProductImage from '../components/ProductImage';
import StatusTimeline from '../components/StatusTimeline';
import { Badge, Button, Card, Empty, Notice, Row, Screen } from '../components/ui';
import { ORDER_STATUS, PAYMENT_STATUS } from '../constants/statuses';
import { callApi } from '../services/api';
import { makeStyles } from '../theme';
import { formatAddress, formatDate, rupees } from '../utils/format';

export default function OrderDetailsScreen({ order, loading, onBack, onPay }) {
  const styles = useStyles();
  const [busy, setBusy] = useState('');
  if (!order) {
    return <Screen title="Order" onBack={onBack}><Empty loading={loading} icon="📦" title="Order not found" /></Screen>;
  }

  const run = (name, task) => async () => {
    setBusy(name);
    try {
      await task();
    } catch (error) {
      Alert.alert('Order', error.message);
    }
    setBusy('');
  };
  const pay = run('pay', async () => {
    // The earlier attempt may have succeeded after the app lost its connection.
    const { paymentStatus } = await callApi('payments', 'sync', { orderId: order.orderId });
    if (paymentStatus === 'paid') return;
    onPay((await callApi('payments', 'start', { orderId: order.orderId })).payment);
  });
  const cancel = () => Alert.alert('Cancel order?', `Order ${order.orderId} will be cancelled.`, [
    { text: 'Keep order', style: 'cancel' },
    { text: 'Cancel order', style: 'destructive', onPress: run('cancel', () => callApi('orders', 'cancel', { orderId: order.orderId })) },
  ]);

  const awaiting = order.orderStatus === 'awaiting_payment';
  const canCancel = awaiting || (order.orderStatus === 'placed' && order.paymentMethod === 'cod');
  return (
    <Screen title="Order details" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <Text style={styles.id} selectable>{order.orderId}</Text>
          <Text style={styles.date}>{formatDate(order.createdAt)}{order.orderType === 'wholesale' ? '  •  Wholesale' : ''}</Text>
          <Badge status={order.orderStatus} label={ORDER_STATUS[order.orderStatus]} />
        </Card>
        {awaiting ? <Notice>This order is reserved but not paid yet.</Notice> : null}
        {awaiting ? <Button label={`Pay ${rupees(order.total)}`} onPress={pay} loading={busy === 'pay'} disabled={Boolean(busy)} style={styles.button} /> : null}
        <Card title="Order status"><StatusTimeline history={order.statusHistory} labels={ORDER_STATUS} /></Card>
        <Card title="Products">
          {order.items.map((item) => (
            <View key={item.productId} style={styles.item}>
              <ProductImage uri={item.image} style={styles.image} />
              <View style={styles.flex}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.date}>{rupees(item.unitPrice)} × {item.quantity}</Text>
              </View>
              <Text style={styles.name}>{rupees(item.lineTotal)}</Text>
            </View>
          ))}
          <Row strong label="Total" value={rupees(order.total)} />
        </Card>
        <Card title="Payment">
          <Row label="Method" value={order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay (test)'} />
          <Row label="Status" value={PAYMENT_STATUS[order.paymentStatus]} />
          {order.razorpay?.paymentId ? <Row label="Payment ID" value={order.razorpay.paymentId} /> : null}
        </Card>
        <Card title="Delivery address">
          <Text style={styles.name}>{order.customerName}</Text>
          <Text style={styles.address}>{formatAddress(order.address)}</Text>
          <Text style={styles.date}>+91 {order.customerPhone}</Text>
        </Card>
        {canCancel ? <Button kind="danger" label="Cancel Order" onPress={cancel} loading={busy === 'cancel'} disabled={Boolean(busy)} /> : null}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { padding: 14, paddingBottom: 50 },
  flex: { flex: 1 },
  id: { color: c.accent, fontWeight: 'bold', fontSize: 20 },
  date: { color: c.muted, marginVertical: 6 },
  button: { marginBottom: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  image: { width: 56, height: 56 },
  name: { color: c.text, fontWeight: '600' },
  address: { color: c.text, marginTop: 6, lineHeight: 20 },
}));
