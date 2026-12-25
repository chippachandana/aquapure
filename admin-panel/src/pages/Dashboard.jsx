import { Link } from 'react-router-dom';
import OrdersTable from '../components/OrdersTable.jsx';
import { Page } from '../components/ui.jsx';
import { useData } from '../data.jsx';
import { rupees } from '../format.js';

const OPEN = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery'];

export default function Dashboard() {
  const { orders, dealers, services, products, loaded, errors } = useData();
  const count = (list, test) => list.filter(test).length;
  const revenue = orders.filter((order) => order.paymentStatus === 'paid').reduce((sum, order) => sum + order.total, 0);
  const stats = [
    ['Total orders', orders.length, '/orders'],
    ['Open orders', count(orders, (order) => OPEN.includes(order.orderStatus)), '/orders'],
    ['Delivered orders', count(orders, (order) => order.orderStatus === 'delivered'), '/orders?status=delivered'],
    ['Customer orders', count(orders, (order) => order.orderType === 'retail'), '/orders?type=retail'],
    ['Dealer orders', count(orders, (order) => order.orderType === 'wholesale'), '/orders?type=wholesale'],
    ['Paid revenue (test)', rupees(revenue), '/orders'],
    ['Dealers awaiting approval', count(dealers, (dealer) => dealer.status === 'pending'), '/dealers'],
    ['Open service requests', count(services, (request) => !['completed', 'cancelled'].includes(request.status)), '/service'],
    ['Low-stock products', count(products, (product) => product.stock <= 5), '/products'],
  ];
  return (
    <Page title="Dashboard" source={{ loaded: loaded.orders, error: errors.orders }} actions={<span className="live">Live</span>}>
      <section className="stats">
        {stats.map(([label, value, to]) => <Link key={label} to={to} className="stat"><span>{label}</span><strong>{value}</strong></Link>)}
      </section>
      <h2>Latest orders</h2>
      <OrdersTable orders={orders.slice(0, 8)} />
    </Page>
  );
}
