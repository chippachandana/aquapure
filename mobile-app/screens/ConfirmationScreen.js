import React, { useEffect, useState } from 'react';
import { Animated, ScrollView, Text } from 'react-native';
import { Button, Card, Row, Screen } from '../components/ui';
import { ORDER_STATUS, PAYMENT_STATUS } from '../constants/statuses';
import { makeStyles } from '../theme';
import { formatAddress, rupees } from '../utils/format';

export default function ConfirmationScreen({ orderId, order, onTrack, onShop }) {
  const styles = useStyles();
  const [scale] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [scale]);
  return (
    <Screen title="Order confirmed">
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.Text style={[styles.tick, { transform: [{ scale }] }]}>✅</Animated.Text>
        <Text style={styles.title}>Thank you!</Text>
        <Text style={styles.label}>Your order ID</Text>
        <Text style={styles.id} selectable>{orderId}</Text>
        {order ? (
          <Card style={styles.card}>
            <Row label="Items" value={order.itemCount} />
            <Row label="Payment" value={`${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay'} • ${PAYMENT_STATUS[order.paymentStatus]}`} />
            <Row label="Status" value={ORDER_STATUS[order.orderStatus]} />
            <Row label="Deliver to" value={formatAddress(order.address)} />
            <Row strong label="Total" value={rupees(order.total)} />
          </Card>
        ) : null}
        <Button label="Track Order" onPress={onTrack} style={styles.button} />
        <Button kind="secondary" label="Continue Shopping" onPress={onShop} style={styles.button} />
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { padding: 20, alignItems: 'center' },
  tick: { fontSize: 70, marginTop: 12 },
  title: { fontSize: 26, fontWeight: 'bold', color: c.text, marginTop: 8 },
  label: { color: c.muted, marginTop: 14 },
  id: { fontSize: 24, fontWeight: 'bold', color: c.accent, marginVertical: 6, letterSpacing: 1 },
  card: { alignSelf: 'stretch', marginTop: 14 },
  button: { alignSelf: 'stretch', marginBottom: 10 },
}));
