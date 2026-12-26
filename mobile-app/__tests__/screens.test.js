// Renders the real screens with sample data and drives the main flows.
// Firebase, the server and native modules are replaced, so nothing leaves the PC.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ShopApp from '../screens/ShopApp';
import AuthScreen from '../screens/AuthScreen';
import DealerStatusScreen from '../screens/DealerStatusScreen';
import { callApi } from '../services/api';

const mockAt = { toDate: () => new Date('2026-12-25T10:00:00Z'), toMillis: () => 1 };
const mockAddress = { line1: '12 Lake Road', area: 'Saidapet', city: 'Chennai', state: 'Tamil Nadu', pincode: '600015', latitude: 13, longitude: 80 };
const mockData = {
  products: [
    { id: 'WP001', name: 'AquaPure Classic RO', category: 'RO', price: 8999, wholesalePrice: 7199, stock: 20, minimumBulkQuantity: 5, capacity: '10 Litres', warranty: '1 Year', description: 'Clean water', image: "https://example.com/p.jpg" },
    { id: 'WP061', name: 'AquaPure Dispenser', category: 'Dispenser', price: 1000, wholesalePrice: 800, stock: 0, minimumBulkQuantity: 5, capacity: '20 Litres', warranty: '1 Year', description: 'Cooler', image: "https://example.com/p.jpg" },
    { id: 'WP062', name: 'AquaPure Unfinished', category: 'Dispenser', price: 1000, wholesalePrice: 800, stock: 0, minimumBulkQuantity: 5, capacity: '20 Litres', warranty: '1 Year', description: 'Cooler', image: null },
  ],
  orders: [{
    id: 'AQP-1', orderId: 'AQP-1', orderType: 'retail', items: [{ productId: 'WP001', name: 'AquaPure Classic RO', unitPrice: 8999, quantity: 1, lineTotal: 8999 }],
    itemCount: 1, total: 8999, address: mockAddress, customerName: 'Asha', customerPhone: '9876543210', paymentMethod: 'cod', paymentStatus: 'pending',
    orderStatus: 'placed', statusHistory: [{ status: 'placed', at: mockAt }], createdAt: mockAt,
  }],
  serviceRequests: [{ id: 'SRV-1', requestId: 'SRV-1', serviceType: 'Repair', productName: 'AquaPure', issue: 'Leaking', preferredDate: '2026-12-28', address: mockAddress, status: 'requested', statusHistory: [{ status: 'requested', at: mockAt }], createdAt: mockAt }],
  notifications: [{ id: 'n1', title: 'Order placed', body: 'Order AQP-1', type: 'order', reference: 'AQP-1', read: false, createdAt: mockAt }],
};

jest.mock('../firebase', () => ({ auth: {}, db: {} }));
jest.mock('firebase/auth', () => ({ signOut: jest.fn(), signInWithEmailAndPassword: jest.fn(), createUserWithEmailAndPassword: jest.fn() }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), updateDoc: jest.fn(async () => {}) }));
jest.mock('../hooks/useLiveQuery', () => ({ useLiveQuery: (name) => ({ data: mockData[name], loading: false, error: '' }) }));
jest.mock('../services/api', () => ({ API_URL: 'https://example.test', callApi: jest.fn(), newRequestId: () => 'request-0000000001' }));
jest.mock('../services/notifications', () => ({ pushSupported: false, startPush: () => () => {}, stopPush: async () => {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) }));
jest.mock('react-native-webview', () => ({ WebView: () => null }));
jest.mock('expo-location', () => ({}));

const metrics = { frame: { x: 0, y: 0, width: 360, height: 780 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const show = async (element) => {
  await render(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>);
  await act(async () => {});
};
const customer = { role: 'customer', status: 'pending', name: 'Asha', email: 'asha@example.com', phone: '9876543210', address: mockAddress };
const dealer = { ...customer, role: 'dealer', status: 'approved', name: 'Dealer' };
const press = async (label) => { await act(async () => { await fireEvent.press(label); }); };

beforeEach(() => { callApi.mockReset(); jest.spyOn(Alert, 'alert').mockImplementation(() => {}); });

test('customer browses, adds to cart and places a COD order', async () => {
  callApi.mockResolvedValue({ orderId: 'AQP-1', orderStatus: 'placed' });
  await show(<ShopApp uid="u" profile={customer} />);
  expect(screen.getByText('Out of Stock')).toBeTruthy();
  expect(screen.queryByText(/Unfinished/)).toBeNull();
  await press(screen.getByText('Add to Cart'));
  await press(screen.getByText('Cart (1)'));
  await press(screen.getByText('Continue to Checkout'));
  await press(screen.getByText(/Cash on Delivery/));
  await press(screen.getByText(/Place Order/));
  await waitFor(() => screen.getByText('Thank you!'));
  expect(screen.getByText('AQP-1')).toBeTruthy();
  const [endpoint, action, body] = callApi.mock.calls[0];
  expect([endpoint, action, body.paymentMethod]).toEqual(['orders', 'create', 'cod']);
  expect(body.items).toEqual([{ productId: 'WP001', quantity: 1 }]);
  expect(JSON.stringify(body)).not.toMatch(/8999/); // the app never sends prices
});

test('a failed order keeps the cart and shows the reason', async () => {
  callApi.mockRejectedValue(Object.assign(new Error('Only 0 left in stock.'), { answered: true }));
  await show(<ShopApp uid="u" profile={customer} />);
  await press(screen.getByText('Add to Cart'));
  await press(screen.getByText('Cart (1)'));
  await press(screen.getByText('Continue to Checkout'));
  await press(screen.getByText(/Place Order/));
  await waitFor(() => screen.getByText('Only 0 left in stock.'));
  await press(screen.getByLabelText('Back'));
  expect(screen.getByText('Continue to Checkout')).toBeTruthy();
});

test('checkout stops on an invalid address', async () => {
  await show(<ShopApp uid="u" profile={{ ...customer, address: undefined }} />);
  await press(screen.getByText('Add to Cart'));
  await press(screen.getByText('Cart (1)'));
  await press(screen.getByText('Continue to Checkout'));
  await press(screen.getByText(/Place Order/));
  expect(screen.getByText('Enter a valid 6-digit PIN code.')).toBeTruthy();
  expect(callApi).not.toHaveBeenCalled();
});

test('approved dealer sees wholesale prices and bulk minimums', async () => {
  await show(<ShopApp uid="u" profile={dealer} />);
  expect(screen.getByText('₹7,199')).toBeTruthy();
  await press(screen.getByText('Add 5 units'));
  expect(screen.getByText('Cart (5)')).toBeTruthy();
});

test('product, orders, order details, service, notifications and profile render', async () => {
  await show(<ShopApp uid="u" profile={customer} />);
  await press(screen.getByLabelText('View AquaPure Classic RO'));
  expect(screen.getByText('Specifications')).toBeTruthy();
  await press(screen.getByLabelText('Back'));
  await press(screen.getByText('Orders'));
  await press(screen.getByLabelText('Order AQP-1'));
  expect(screen.getByText('Cancel Order')).toBeTruthy();
  await press(screen.getByLabelText('Back'));
  await press(screen.getByText('Service'));
  expect(screen.getByText('Book Service')).toBeTruthy();
  await press(screen.getByText('My requests (1)'));
  expect(screen.getByText('SRV-1')).toBeTruthy();
  await press(screen.getByText('Profile'));
  await act(async () => { await fireEvent(screen.getByLabelText('Dark mode'), 'valueChange', true); });
  expect(screen.getByText('Save Profile')).toBeTruthy();
  await press(screen.getByText('Home'));
  await press(screen.getByLabelText('Notifications, 1 unread'));
  await press(screen.getByText('Order placed'));
  expect(screen.getByText('Order details')).toBeTruthy();
});

test('login and dealer status screens render', async () => {
  await show(<AuthScreen />);
  expect(screen.getByText('Welcome Back')).toBeTruthy();
  await show(<DealerStatusScreen profile={{ status: 'rejected', name: 'D', rejectionReason: 'Missing GST' }} />);
  expect(screen.getByText(/Missing GST/)).toBeTruthy();
});
