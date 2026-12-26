import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '../hooks/useCart';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { startPush } from '../services/notifications';
import { makeStyles } from '../theme';
import { summarizeCart } from '../utils/cart';
import { newestFirst } from '../utils/format';
import CartScreen from './CartScreen';
import CheckoutScreen from './CheckoutScreen';
import ConfirmationScreen from './ConfirmationScreen';
import HomeScreen from './HomeScreen';
import NotificationsScreen from './NotificationsScreen';
import OrderDetailsScreen from './OrderDetailsScreen';
import OrdersScreen from './OrdersScreen';
import PaymentScreen from './PaymentScreen';
import ProductScreen from './ProductScreen';
import ProfileScreen from './ProfileScreen';
import ServiceScreen from './ServiceScreen';

const TABS = [
  { name: 'home', icon: '🏠', label: 'Home' },
  { name: 'cart', icon: '🛒', label: 'Cart' },
  { name: 'orders', icon: '📦', label: 'Orders' },
  { name: 'service', icon: '🔧', label: 'Service' },
  { name: 'profile', icon: '👤', label: 'Profile' },
];

// The signed-in app for customers and approved dealers. It owns the live data
// and a small screen stack; each screen only receives what it needs.
export default function ShopApp({ uid, profile }) {
  const styles = useStyles();
  const isDealer = profile.role === 'dealer';
  const products = useLiveQuery('products');
  const orders = useLiveQuery('orders', 'customerId', uid);
  const services = useLiveQuery('serviceRequests', 'customerId', uid);
  const notifications = useLiveQuery('notifications', 'uid', uid);
  const [cart, setCart] = useCart(uid);
  const [stack, setStack] = useState([{ name: 'home' }]);
  const current = stack[stack.length - 1];

  // Products stay hidden until their image is ready.
  const catalog = useMemo(() => products.data.filter((item) => item.image).sort((a, b) => a.id.localeCompare(b.id)), [products.data]);
  const summary = useMemo(() => summarizeCart(catalog, cart, isDealer), [catalog, cart, isDealer]);
  const sortedOrders = useMemo(() => [...orders.data].sort(newestFirst), [orders.data]);
  const sortedServices = useMemo(() => [...services.data].sort(newestFirst), [services.data]);
  const sortedNotifications = useMemo(() => [...notifications.data].sort(newestFirst), [notifications.data]);
  const unread = notifications.data.filter((item) => !item.read).length;

  const open = (name, params) => setStack((previous) => [...previous, { name, ...params }]);
  const openTab = (name) => setStack(name === 'home' ? [{ name }] : [{ name: 'home' }, { name }]);
  const replace = (name, params) => setStack([{ name: 'home' }, { name, ...params }]);
  const back = () => setStack((previous) => (previous.length > 1 ? previous.slice(0, -1) : previous));
  const openReference = ({ type, reference }) => {
    if (type === 'order') replace('order', { orderId: reference });
    else if (type === 'service') openTab('service');
  };

  // Payment handles its own back press so a payment is always checked first.
  const depth = stack.length;
  const ownsBack = current.name === 'payment';
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (ownsBack || depth === 1) return false;
      setStack((previous) => previous.slice(0, -1));
      return true;
    });
    return () => subscription.remove();
  }, [depth, ownsBack]);

  const openReferenceRef = useRef(openReference);
  useEffect(() => { openReferenceRef.current = openReference; });
  useEffect(() => startPush(uid, (data) => openReferenceRef.current(data || {})), [uid]);

  const shared = { profile, uid, isDealer, onBack: back };
  const cartProps = { cart, setCart, isDealer };
  const order = current.orderId ? orders.data.find((item) => item.id === current.orderId) : null;

  const screens = {
    home: () => (
      <HomeScreen {...shared} {...cartProps} products={catalog} loading={products.loading} error={products.error}
        cartCount={summary.count} unread={unread} onOpenCart={() => openTab('cart')}
        onOpenNotifications={() => open('notifications')} onOpenProduct={(product) => open('product', { productId: product.id })} />
    ),
    product: () => (
      <ProductScreen {...shared} {...cartProps} product={catalog.find((item) => item.id === current.productId)} onOpenCart={() => openTab('cart')} />
    ),
    cart: () => (
      <CartScreen {...shared} {...cartProps} summary={summary} loading={products.loading} onShop={() => openTab('home')} onCheckout={() => open('checkout')} />
    ),
    checkout: () => (
      <CheckoutScreen {...shared} summary={summary}
        onPlaced={(orderId, payment) => {
          setCart({}); // only after the server has confirmed the order
          replace(payment ? 'payment' : 'confirmation', { orderId, payment });
        }} />
    ),
    payment: () => (
      <PaymentScreen orderId={current.orderId} payment={current.payment} profile={profile} order={order}
        onDone={(paid) => replace(paid ? 'confirmation' : 'order', { orderId: current.orderId })} />
    ),
    confirmation: () => (
      <ConfirmationScreen orderId={current.orderId} order={order} onTrack={() => replace('order', { orderId: current.orderId })} onShop={() => openTab('home')} />
    ),
    orders: () => (
      <OrdersScreen {...shared} orders={sortedOrders} loading={orders.loading} error={orders.error} onShop={() => openTab('home')}
        onOpen={(item) => open('order', { orderId: item.orderId })} />
    ),
    order: () => (
      <OrderDetailsScreen {...shared} order={order} loading={orders.loading}
        onPay={(payment) => open('payment', { orderId: current.orderId, payment })} />
    ),
    service: () => (
      <ServiceScreen {...shared} requests={sortedServices} loading={services.loading} error={services.error} orders={sortedOrders} />
    ),
    notifications: () => (
      <NotificationsScreen {...shared} items={sortedNotifications} loading={notifications.loading} onOpen={openReference} />
    ),
    profile: () => <ProfileScreen {...shared} />,
  };

  const showTabs = TABS.some((tab) => tab.name === current.name);
  return (
    <View style={styles.flex}>
      <View style={styles.flex} key={`${current.name}-${current.orderId || current.productId || ''}`}>{screens[current.name]()}</View>
      {showTabs ? (
        <SafeAreaView edges={['bottom']} style={styles.tabs}>
          {TABS.map((tab) => (
            <TouchableOpacity key={tab.name} style={styles.tab} onPress={() => openTab(tab.name)}
              accessibilityRole="tab" accessibilityState={{ selected: current.name === tab.name }}>
              <Text style={[styles.icon, current.name !== tab.name && styles.dim]}>{tab.icon}</Text>
              <Text style={[styles.label, current.name === tab.name && styles.active]}>
                {tab.label}{tab.name === 'cart' && summary.count ? ` (${summary.count})` : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  tabs: { flexDirection: 'row', backgroundColor: c.card, borderTopWidth: 1, borderColor: c.border },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9 },
  icon: { fontSize: 21 },
  dim: { opacity: 0.6 },
  label: { fontSize: 11, color: c.muted, marginTop: 2 },
  active: { color: c.accent, fontWeight: 'bold' },
}));
