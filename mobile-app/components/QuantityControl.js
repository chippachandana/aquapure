import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { makeStyles } from '../theme';
import { changeQuantity, setQuantity } from '../utils/cart';

export default function QuantityControl({ product, cart, setCart, isDealer }) {
  const styles = useStyles();
  const quantity = cart[product.id] || 0;
  const [draft, setDraft] = useState(null); // text while typing a bulk quantity
  const step = (change) => () => setCart((previous) => changeQuantity(previous, product, change, isDealer));
  const commit = () => {
    if (draft) setCart((previous) => setQuantity(previous, product, Number(draft), isDealer));
    setDraft(null);
  };
  const atMax = quantity >= product.stock;
  return (
    <View style={styles.row}>
      <TouchableOpacity style={styles.button} onPress={step(-1)} accessibilityRole="button" accessibilityLabel="Decrease quantity">
        <Text style={styles.symbol}>−</Text>
      </TouchableOpacity>
      {isDealer ? (
        <TextInput style={styles.input} keyboardType="number-pad" maxLength={4} accessibilityLabel="Quantity" selectTextOnFocus
          value={draft ?? String(quantity)} onChangeText={(text) => setDraft(text.replace(/\D/g, ''))} onEndEditing={commit} onBlur={commit} />
      ) : <Text style={styles.quantity}>{quantity}</Text>}
      <TouchableOpacity style={[styles.button, atMax && styles.off]} disabled={atMax} onPress={step(1)} accessibilityRole="button" accessibilityLabel="Increase quantity">
        <Text style={styles.symbol}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { backgroundColor: c.soft, width: 38, height: 38, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  off: { opacity: 0.4 },
  symbol: { fontSize: 22, color: c.accent, fontWeight: 'bold' },
  quantity: { minWidth: 24, textAlign: 'center', fontSize: 16, fontWeight: 'bold', color: c.text },
  input: { minWidth: 58, textAlign: 'center', fontSize: 16, fontWeight: 'bold', color: c.text, borderWidth: 1, borderColor: c.border, borderRadius: 8, paddingVertical: 6 },
}));
