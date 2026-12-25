import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ORDER_STATUS, PAYMENT_STATUS } from '../../shared/statuses.js';
import OrdersTable from '../components/OrdersTable.jsx';
import { Page, Search, Select } from '../components/ui.jsx';
import { useData } from '../data.jsx';
import { matches } from '../format.js';

export default function Orders() {
  const { orders, loaded, errors } = useData();
  const [search, setSearch] = useState('');
  const [params, setParams] = useSearchParams();
  const filter = (name) => params.get(name) || '';
  const setFilter = (name) => (value) => setParams((previous) => {
    if (value) previous.set(name, value); else previous.delete(name);
    return previous;
  }, { replace: true });
  const shown = orders.filter((order) =>
    (!filter('status') || order.orderStatus === filter('status'))
    && (!filter('payment') || order.paymentStatus === filter('payment'))
    && (!filter('type') || order.orderType === filter('type'))
    && (!filter('customer') || order.customerId === filter('customer'))
    && matches(search, order.orderId, order.customerName, order.customerEmail, order.customerPhone));
  return (
    <Page title={`Orders (${shown.length})`} source={{ loaded: loaded.orders, error: errors.orders }} actions={<span className="live">Live</span>}>
      <div className="filters">
        <Search value={search} onChange={setSearch} placeholder="Search order ID, name, email or phone" />
        <Select label="Status" value={filter('status')} onChange={setFilter('status')} options={ORDER_STATUS} />
        <Select label="Payment" value={filter('payment')} onChange={setFilter('payment')} options={PAYMENT_STATUS} />
        <Select label="Type" value={filter('type')} onChange={setFilter('type')} options={{ retail: 'Customer', wholesale: 'Dealer' }} />
        {filter('customer') ? <button type="button" className="secondary" onClick={() => setFilter('customer')('')}>Show all accounts</button> : null}
      </div>
      <OrdersTable orders={shown} />
    </Page>
  );
}
