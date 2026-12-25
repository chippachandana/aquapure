import React from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { Badge, Button, Empty, Screen } from '../components/ui';
import { ORDER_STATUS } from '../constants/statuses';
import { makeStyles } from '../theme';
import { formatDate, rupees } from '../utils/format';

export default function OrdersScreen({ orders, loading, error, isDealer, onBack, onOpen, onShop }) {
  const styles = useStyles();
  return (
    <Screen title={isDealer ? 'Bulk Orders' : 'My Orders'} onBack={onBack}>
      <FlatList
        data={orders} keyExtractor={(item) => item.id} contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => onOpen(item)} accessibilityRole="button" accessibilityLabel={`Order ${item.orderId}`}>
            <View style={styles.row}>
              <Text style={styles.id}>{item.orderId}</Text>
              <Badge status={item.orderStatus} label={ORDER_STATUS[item.orderStatus]} />
            </View>
            <Text style={styles.items} numberOfLines={2}>{item.items.map((line) => `${line.name} × ${line.quantity}`).join(', ')}</Text>
            <View style={styles.row}>
              <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
              <Text style={styles.total}>{rupees(item.total)}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={(
          <Empty loading={loading} icon={error ? '⚠️' : '📦'} title={error ? 'Unable to load orders' : 'No orders yet'}
            message={error || 'Your orders will appear here.'} action={error ? null : <Button label="Start Shopping" onPress={onShop} />} />
        )}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: { padding: 14, flexGrow: 1 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 16, marginBottom: 12, elevation: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  id: { color: c.text, fontWeight: 'bold', fontSize: 15 },
  items: { color: c.text, marginVertical: 10 },
  date: { color: c.muted, fontSize: 13 },
  total: { color: c.accent, fontWeight: 'bold', fontSize: 16 },
}));
