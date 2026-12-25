
import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';

export default function CartScreen({
  products,
  cart,
  setCart,
  onBack,
  onCheckout,
}) {
  const cartItems = products
    .filter((product) => cart[product.id] > 0)
    .map((product) => ({
      ...product,
      quantity: cart[product.id],
    }));

  const total = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const itemCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const changeQuantity = (id, change, stock) => {
    setCart((previous) => {
      const updated = { ...previous };
      const quantity = (updated[id] || 0) + change;

      if (quantity <= 0) {
        delete updated[id];
      } else if (quantity <= stock) {
        updated[id] = quantity;
      }

      return updated;
    });
  };

  const removeItem = (id) => {
    setCart((previous) => {
      const updated = { ...previous };
      delete updated[id];
      return updated;
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.productCard}>
      {item.image ? (
        <Image
          source={{ uri: item.image }}
          style={styles.image}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.placeholder}>
          <Text style={{ fontSize: 30 }}>💧</Text>
        </View>
      )}

      <View style={styles.details}>
        <Text style={styles.name}>{item.name}</Text>

        <Text style={styles.capacity}>
          {item.capacity}
        </Text>

        <Text style={styles.price}>
          ₹{item.price.toLocaleString('en-IN')}
        </Text>

        <View style={styles.quantityRow}>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() =>
              changeQuantity(item.id, -1, item.stock)
            }
          >
            <Text style={styles.quantityButtonText}>−</Text>
          </TouchableOpacity>

          <Text style={styles.quantity}>
            {item.quantity}
          </Text>

          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() =>
              changeQuantity(item.id, 1, item.stock)
            }
          >
            <Text style={styles.quantityButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.subtotal}>
          Subtotal: ₹
          {(item.price * item.quantity).toLocaleString('en-IN')}
        </Text>

        <TouchableOpacity
          onPress={() => removeItem(item.id)}
        >
          <Text style={styles.remove}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="#1565C0"
        barStyle="light-content"
      />

      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>My Cart</Text>

        <Text style={styles.count}>{itemCount} items</Text>
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ fontSize: 65 }}>🛒</Text>

          <Text style={styles.emptyTitle}>
            Your cart is empty
          </Text>

          <Text style={styles.emptyDescription}>
            Explore our water purifiers and add your favourites.
          </Text>

          <TouchableOpacity
            style={styles.checkoutButton}
            onPress={onBack}
          >
            <Text style={styles.checkoutText}>
              Continue Shopping
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 15 }}
          />

          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>
              Order Summary
            </Text>

            <View style={styles.summaryRow}>
              <Text>Subtotal</Text>
              <Text>₹{total.toLocaleString('en-IN')}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text>Delivery</Text>
              <Text style={{ color: '#15803D' }}>FREE</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.total}>Total Amount</Text>
              <Text style={styles.total}>
                ₹{total.toLocaleString('en-IN')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={() => onCheckout(cartItems, total)}
            >
              <Text style={styles.checkoutText}>
                Continue to Checkout
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FB',
    paddingTop: StatusBar.currentHeight || 0,
  },
  header: {
    backgroundColor: '#1565C0',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    color: '#FFFFFF',
    fontSize: 17,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  count: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    elevation: 2,
  },
  image: {
    width: 110,
    height: 140,
    borderRadius: 8,
  },
  placeholder: {
    width: 110,
    height: 140,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  details: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172033',
  },
  capacity: {
    color: '#64748B',
    marginTop: 4,
  },
  price: {
    fontSize: 17,
    color: '#1565C0',
    fontWeight: 'bold',
    marginTop: 5,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  quantityButton: {
    backgroundColor: '#E3F2FD',
    width: 34,
    height: 34,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    fontSize: 22,
    color: '#1565C0',
    fontWeight: 'bold',
  },
  quantity: {
    marginHorizontal: 15,
    fontSize: 16,
    fontWeight: 'bold',
  },
  subtotal: {
    marginTop: 8,
    fontWeight: '600',
  },
  remove: {
    color: '#DC2626',
    marginTop: 8,
    fontWeight: '600',
  },
  summary: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    elevation: 5,
  },
  summaryTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginBottom: 15,
  },
  total: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  checkoutButton: {
    backgroundColor: '#1565C0',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 15,
  },
  emptyDescription: {
    color: '#64748B',
    textAlign: 'center',
    marginVertical: 15,
  },
});
