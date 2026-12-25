import React from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import ProductImage from '../components/ProductImage';
import QuantityControl from '../components/QuantityControl';
import { Button, Empty, Row, Screen } from '../components/ui';
import { makeStyles } from '../theme';
import { setQuantity } from '../utils/cart';
import { rupees } from '../utils/format';

export default function CartScreen({ summary, cart, setCart, isDealer, loading, onBack, onShop, onCheckout }) {
  const styles = useStyles();
  const renderItem = ({ item }) => (
    <View style={styles.product}>
      <ProductImage uri={item.image} style={styles.image} />
      <View style={styles.details}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.price}>{rupees(item.unitPrice)}{isDealer ? ' wholesale' : ''}</Text>
        <QuantityControl product={item} cart={cart} setCart={setCart} isDealer={isDealer} />
        {item.problem ? <Text style={styles.problem}>{item.problem}</Text> : null}
        <View style={styles.bottom}>
          <Text style={styles.subtotal}>Subtotal: {rupees(item.lineTotal)}</Text>
          <TouchableOpacity hitSlop={10} onPress={() => setCart((previous) => setQuantity(previous, item, 0, isDealer))}
            accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`}>
            <Text style={styles.remove}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <Screen title={isDealer ? 'Bulk Cart' : 'My Cart'} onBack={onBack} right={<Text style={styles.count}>{summary.count} items</Text>}>
      {summary.items.length === 0 ? (
        <Empty loading={loading} icon="🛒" title="Your cart is empty" message="Explore our water purifiers and add your favourites."
          action={<Button label="Continue Shopping" onPress={onShop} />} />
      ) : (
        <>
          <FlatList data={summary.items} keyExtractor={(item) => item.id} renderItem={renderItem} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" />
          <View style={styles.summary}>
            <Row label="Subtotal" value={rupees(summary.total)} />
            <Row label="Delivery" value="FREE" />
            <Row strong label="Total Amount" value={rupees(summary.total)} />
            <Button label="Continue to Checkout" onPress={onCheckout} disabled={!summary.valid} />
          </View>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  count: { color: '#FFFFFF' },
  list: { padding: 14 },
  product: { flexDirection: 'row', backgroundColor: c.card, borderRadius: 12, padding: 12, marginBottom: 12, elevation: 1 },
  image: { width: 100, height: 130 },
  details: { flex: 1, marginLeft: 12 },
  name: { fontSize: 16, fontWeight: 'bold', color: c.text },
  price: { fontSize: 16, color: c.accent, fontWeight: 'bold', marginVertical: 6 },
  problem: { color: c.danger, marginTop: 6 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  subtotal: { fontWeight: '600', color: c.text },
  remove: { color: c.danger, fontWeight: '600' },
  summary: { backgroundColor: c.card, padding: 18, borderTopLeftRadius: 18, borderTopRightRadius: 18, elevation: 5 },
}));
