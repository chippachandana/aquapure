import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import ProductImage, { ImageZoom } from '../components/ProductImage';
import QuantityControl from '../components/QuantityControl';
import { Button, Card, Empty, Row, Screen } from '../components/ui';
import { makeStyles } from '../theme';
import { canBuy, changeQuantity, minimumQuantity, unitPrice } from '../utils/cart';
import { rupees } from '../utils/format';

export default function ProductScreen({ product, cart, setCart, isDealer, onBack, onOpenCart }) {
  const styles = useStyles();
  const [zoom, setZoom] = useState(false);
  if (!product) return <Screen title="Product" onBack={onBack}><Empty icon="🔍" title="Product not available" /></Screen>;

  const available = canBuy(product, isDealer);
  const minimum = minimumQuantity(product, isDealer);
  return (
    <Screen title="Product details" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity disabled={!product.image} onPress={() => setZoom(true)} accessibilityRole="imagebutton" accessibilityLabel="Zoom product image">
          <ProductImage uri={product.image} style={styles.image} />
          {product.image ? <Text style={styles.zoom}>🔍 Tap to zoom</Text> : null}
        </TouchableOpacity>
        <Text style={styles.name}>{product.name}</Text>
        <Text style={styles.price}>{rupees(unitPrice(product, isDealer))}{isDealer ? <Text style={styles.per}>  per unit, wholesale</Text> : null}</Text>
        <Card title="Specifications">
          <Row label="Category" value={product.category} />
          {product.capacity ? <Row label={/litre/i.test(product.capacity) ? 'Capacity' : 'Specification'} value={product.capacity} /> : null}
          <Row label="Warranty" value={product.warranty} />
          <Row label="Availability" value={available ? `${product.stock} in stock` : 'Out of stock'} />
          {isDealer ? <Row label="Retail price" value={rupees(product.price)} /> : null}
          {isDealer ? <Row label="Minimum bulk order" value={`${minimum} units`} /> : null}
        </Card>
        <Card title="Description"><Text style={styles.text}>{product.description}</Text></Card>
      </ScrollView>
      <View style={styles.footer}>
        {cart[product.id] ? (
          <View style={styles.inCart}>
            <QuantityControl product={product} cart={cart} setCart={setCart} isDealer={isDealer} />
            <Button label="View Cart" onPress={onOpenCart} style={styles.flex} />
          </View>
        ) : (
          <Button disabled={!available} label={!available ? 'Out of Stock' : isDealer ? `Add ${minimum} units to Cart` : 'Add to Cart'}
            onPress={() => setCart((previous) => changeQuantity(previous, product, 1, isDealer))} />
        )}
      </View>
      {zoom ? <ImageZoom visible uri={product.image} onClose={() => setZoom(false)} /> : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: { padding: 16 },
  image: { width: '100%', height: 300 },
  zoom: { textAlign: 'center', color: c.muted, marginTop: 6 },
  name: { fontSize: 22, fontWeight: 'bold', color: c.text, marginTop: 14 },
  price: { fontSize: 24, fontWeight: 'bold', color: c.accent, marginVertical: 8 },
  per: { fontSize: 14, color: c.muted, fontWeight: 'normal' },
  text: { color: c.text, lineHeight: 21 },
  footer: { padding: 14, paddingBottom: 34, backgroundColor: c.card, borderTopWidth: 1, borderColor: c.border },
  inCart: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  flex: { flex: 1 },
}));
