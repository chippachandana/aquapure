import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ProductImage from '../components/ProductImage';
import { Chip, Empty, Screen } from '../components/ui';
import { makeStyles, useTheme } from '../theme';
import { canBuy, changeQuantity, minimumQuantity, unitPrice } from '../utils/cart';
import { rupees } from '../utils/format';

const CATEGORY_ORDER = ['RO', 'UV', 'UF', 'RO + UV', 'RO + UV + UF', 'Alkaline', 'Dispenser', 'Pump', 'Filter', 'Spare Part'];

export default function HomeScreen({
  profile, products, loading, error, cart, setCart, isDealer, cartCount, unread, onOpenCart, onOpenNotifications, onOpenProduct,
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  // Only offer categories that exist in the catalog.
  const categories = useMemo(() => {
    const present = new Set(products.map((product) => product.category));
    return ['All', ...CATEGORY_ORDER.filter((name) => present.has(name)), ...[...present].filter((name) => !CATEGORY_ORDER.includes(name))];
  }, [products]);

  const filtered = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((product) => (category === 'All' || product.category === category)
      && words.every((word) => `${product.name} ${product.category} ${product.description || ''}`.toLowerCase().includes(word)));
  }, [products, search, category]);

  const renderProduct = ({ item }) => {
    const inCart = cart[item.id] || 0;
    const available = canBuy(item, isDealer);
    const full = inCart >= item.stock;
    const minimum = minimumQuantity(item, isDealer);
    const label = !available ? 'Out of Stock' : full ? `In cart (${inCart}) - Max` : inCart ? `In cart (${inCart}) +` : isDealer ? `Add ${minimum} units` : 'Add to Cart';
    return (
      <View style={styles.product}>
        <TouchableOpacity onPress={() => onOpenProduct(item)} accessibilityRole="button" accessibilityLabel={`View ${item.name}`}>
          <ProductImage uri={item.image} style={styles.image} />
          <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.meta} numberOfLines={1}>{[item.capacity, item.category].filter(Boolean).join(' | ')}</Text>
          <Text style={styles.price}>{rupees(unitPrice(item, isDealer))}</Text>
          {isDealer ? <Text style={styles.retail}>Retail {rupees(item.price)}</Text> : null}
          <Text style={[styles.stock, item.stock <= 5 && styles.lowStock]}>
            {!available ? 'Out of stock' : item.stock <= 5 ? `Only ${item.stock} left` : isDealer ? `${item.stock} in stock` : 'In stock'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.add, (!available || full) && styles.addDisabled]} disabled={!available || full}
          onPress={() => setCart((previous) => changeQuantity(previous, item, 1, isDealer))} accessibilityRole="button">
          <Text style={styles.addText}>{label}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.logo}>💧 AquaPure</Text>
          <TouchableOpacity onPress={onOpenNotifications} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Notifications, ${unread} unread`}>
            <Text style={styles.headerIcon}>🔔{unread ? ` ${unread}` : ''}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenCart} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Cart, ${cartCount} items`}>
            <Text style={styles.headerIcon}>🛒 {cartCount}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.welcome}>Welcome, {profile.name || 'Customer'}!{isDealer ? '  •  Approved dealer' : ''}</Text>
        <TextInput style={styles.search} placeholder="Search purifiers, filters, pumps..." placeholderTextColor={colors.muted}
          value={search} onChangeText={setSearch} returnKeyType="search" accessibilityLabel="Search products" />
      </View>
      <FlatList
        data={filtered} keyExtractor={(item) => item.id} renderItem={renderProduct} numColumns={2}
        contentContainerStyle={styles.list} columnWrapperStyle={styles.columns} showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled" initialNumToRender={8}
        ListHeaderComponent={(
          <View>
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>{isDealer ? 'Wholesale Catalog' : 'Pure Water, Better Life'}</Text>
              <Text style={styles.bannerText}>{isDealer ? 'Dealer prices with minimum bulk quantities' : 'Purifiers, dispensers, pumps, filters and spares'}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
              {categories.map((name) => <Chip key={name} label={name} selected={category === name} onPress={() => setCategory(name)} />)}
            </ScrollView>
            <Text style={styles.section}>Products ({filtered.length})</Text>
          </View>
        )}
        ListEmptyComponent={(
          <Empty loading={loading} icon={error ? '⚠️' : '🔍'} title={error ? 'Unable to load products' : 'No products found'}
            message={error || 'Try another search or category.'} />
        )}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  header: { backgroundColor: c.header, padding: 18, paddingTop: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  logo: { flex: 1, color: '#FFFFFF', fontSize: 25, fontWeight: 'bold' },
  headerIcon: { color: '#FFFFFF', fontSize: 19 },
  welcome: { color: c.headerText, marginTop: 6, marginBottom: 12 },
  search: { backgroundColor: c.card, borderRadius: 10, padding: 12, fontSize: 15, color: c.text },
  list: { padding: 12, paddingBottom: 20 },
  banner: { backgroundColor: c.soft, padding: 20, borderRadius: 14, marginBottom: 14 },
  bannerTitle: { fontSize: 21, fontWeight: 'bold', color: c.accent },
  bannerText: { color: c.accent, marginTop: 5 },
  categories: { gap: 8, paddingBottom: 14 },
  section: { fontSize: 18, fontWeight: 'bold', color: c.text, marginBottom: 12 },
  columns: { justifyContent: 'space-between' },
  product: { width: '48.5%', backgroundColor: c.card, padding: 10, borderRadius: 12, marginBottom: 12, elevation: 2, justifyContent: 'space-between' },
  image: { width: '100%', height: 130 },
  name: { fontSize: 15, fontWeight: 'bold', color: c.text, marginTop: 10, minHeight: 40 },
  meta: { color: c.muted, fontSize: 12, marginTop: 4 },
  price: { fontSize: 18, fontWeight: 'bold', color: c.accent, marginTop: 5 },
  retail: { color: c.muted, fontSize: 12, textDecorationLine: 'line-through' },
  stock: { fontSize: 12, color: c.success, marginTop: 3 },
  lowStock: { color: c.danger },
  add: { backgroundColor: c.primary, padding: 11, borderRadius: 8, alignItems: 'center', marginTop: 9 },
  addDisabled: { backgroundColor: c.disabled },
  addText: { color: c.onPrimary, fontWeight: 'bold', fontSize: 12 },
}));
