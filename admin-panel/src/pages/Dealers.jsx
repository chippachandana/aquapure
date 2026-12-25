import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEALER_STATUS } from '../../shared/statuses.js';
import { Badge, Empty, Page, Search, Select } from '../components/ui.jsx';
import { useData } from '../data.jsx';
import { formatAddress, formatDate, matches } from '../format.js';

function DealerCard({ dealer, orderCount }) {
  const { act } = useData();
  const [busy, setBusy] = useState(false);
  const decide = (status) => async () => {
    let reason = '';
    if (status === 'rejected') {
      reason = window.prompt('Reason shown to the dealer (optional):', '');
      if (reason === null) return;
    }
    setBusy(true);
    await act('dealerStatus', { uid: dealer.id, status, reason }, `${dealer.name} has been ${status}`);
    setBusy(false);
  };
  return (
    <article className="card">
      <header><h3>{dealer.name}</h3><Badge status={dealer.status} label={DEALER_STATUS[dealer.status]} /></header>
      <p>{dealer.email}{dealer.phone ? <><br />+91 {dealer.phone}</> : null}</p>
      {dealer.address ? <p>{formatAddress(dealer.address)}</p> : null}
      <p className="muted">Registered {formatDate(dealer.createdAt)}</p>
      {dealer.rejectionReason ? <p className="muted">Reason: {dealer.rejectionReason}</p> : null}
      <div className="actions">
        {dealer.status !== 'approved' ? <button type="button" disabled={busy} onClick={decide('approved')}>Approve</button> : null}
        {dealer.status !== 'rejected' ? <button type="button" className="danger" disabled={busy} onClick={decide('rejected')}>{dealer.status === 'approved' ? 'Revoke' : 'Reject'}</button> : null}
        <Link to={`/orders?customer=${dealer.id}`}>{orderCount} orders</Link>
      </div>
    </article>
  );
}

export default function Dealers() {
  const { dealers, orders, loaded, errors } = useData();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const rank = { pending: 0, approved: 1, rejected: 2 };
  const shown = dealers
    .filter((dealer) => (!status || dealer.status === status) && matches(search, dealer.name, dealer.email, dealer.phone || ''))
    .sort((a, b) => rank[a.status] - rank[b.status] || a.name.localeCompare(b.name));
  return (
    <Page title={`Dealers (${shown.length})`} source={{ loaded: loaded.dealers, error: errors.dealers }}>
      <div className="filters">
        <Search value={search} onChange={setSearch} placeholder="Search name, email or phone" />
        <Select label="Status" value={status} onChange={setStatus} options={DEALER_STATUS} />
      </div>
      {shown.length ? <div className="cards">{shown.map((dealer) => <DealerCard key={dealer.id} dealer={dealer} orderCount={orders.filter((order) => order.customerId === dealer.id).length} />)}</div> : <Empty>No dealers to show.</Empty>}
    </Page>
  );
}
