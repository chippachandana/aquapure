import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ORDER_STATUS, ORDER_TRANSITIONS, PAYMENT_STATUS } from '../../shared/statuses.js';
import { useData } from '../data.jsx';
import { db } from '../firebase.js';
import { formatAddress, formatDate, rupees } from '../format.js';
import { Badge, Delivery, Detail, Drawer, Empty, StatusActions } from './ui.jsx';

function OrderDrawer({ order, onClose }) {
  const { act } = useData();
  const [notifications, setNotifications] = useState([]);
  useEffect(() => onSnapshot(query(collection(db, 'notifications'), where('reference', '==', order.id)),
    (snapshot) => setNotifications(snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))), console.error), [order.id]);
  const { latitude, longitude } = order.address;
  return (
    <Drawer title={order.orderId} onClose={onClose}>
      <p><Badge status={order.orderStatus} label={ORDER_STATUS[order.orderStatus]} /> <Badge status={order.paymentStatus} label={`Payment: ${PAYMENT_STATUS[order.paymentStatus]}`} /></p>
      <StatusActions current={order.orderStatus} transitions={ORDER_TRANSITIONS} labels={ORDER_STATUS}
        onChange={(status) => act('orderStatus', { orderId: order.id, status }, `${order.id} is now ${ORDER_STATUS[status].toLowerCase()}`)} />
      <dl>
        <Detail label="Customer">{order.customerName} ({order.orderType === 'wholesale' ? 'Dealer' : 'Customer'})</Detail>
        <Detail label="Contact">{order.customerEmail}<br />+91 {order.customerPhone}</Detail>
        <Detail label="Ordered">{formatDate(order.createdAt)}</Detail>
        <Detail label="Payment method">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay (test)'}</Detail>
        {order.razorpay?.paymentId ? <Detail label="Payment ID">{order.razorpay.paymentId}</Detail> : null}
        <Detail label="Address">
          {formatAddress(order.address)}
          {latitude != null ? <><br /><a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`}>View on map</a></> : null}
        </Detail>
      </dl>
      <h3>Products</h3>
      <table>
        <thead><tr><th>Product</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Total</th></tr></thead>
        <tbody>
          {order.items.map((item) => <tr key={item.productId}><td>{item.name}</td><td className="num">{rupees(item.unitPrice)}</td><td className="num">{item.quantity}</td><td className="num">{rupees(item.lineTotal)}</td></tr>)}
          <tr><th colSpan="3">Total</th><th className="num">{rupees(order.total)}</th></tr>
        </tbody>
      </table>
      <h3>History</h3>
      <ul>{order.statusHistory.map((entry, index) => <li key={index}>{ORDER_STATUS[entry.status]} <span className="muted">{formatDate(entry.at)}</span></li>)}</ul>
      <h3>Notifications</h3>
      {notifications.length ? <Delivery items={notifications} /> : <p className="muted">None sent yet</p>}
    </Drawer>
  );
}

export default function OrdersTable({ orders }) {
  const { fresh } = useData();
  const [openId, setOpenId] = useState('');
  const open = orders.find((order) => order.id === openId);
  if (!orders.length) return <Empty>No orders to show.</Empty>;
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Products</th><th className="num">Total</th><th>Payment</th><th>Status</th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className={fresh.has(order.id) ? 'fresh' : ''}>
                <td><button type="button" className="link" onClick={() => setOpenId(order.id)}>{order.orderId}</button></td>
                <td>{order.customerName}<br /><span className="muted">{order.orderType === 'wholesale' ? 'Dealer' : 'Customer'}</span></td>
                <td>{formatDate(order.createdAt)}</td>
                <td className="wide">{order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}</td>
                <td className="num">{rupees(order.total)}</td>
                <td><Badge status={order.paymentStatus} label={PAYMENT_STATUS[order.paymentStatus]} /></td>
                <td><Badge status={order.orderStatus} label={ORDER_STATUS[order.orderStatus]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open ? <OrderDrawer key={open.id} order={open} onClose={() => setOpenId('')} /> : null}
    </>
  );
}
