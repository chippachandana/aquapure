import { useState } from 'react';
import { SERVICE_STATUS, SERVICE_TRANSITIONS, SERVICE_TYPES } from '../../shared/statuses.js';
import { Badge, Detail, Empty, Page, Search, Select, StatusActions } from '../components/ui.jsx';
import { useData } from '../data.jsx';
import { formatAddress, formatDate, matches } from '../format.js';

export default function Service() {
  const { services, loaded, errors, act } = useData();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const shown = services.filter((request) => (!status || request.status === status) && (!type || request.serviceType === type)
    && matches(search, request.requestId, request.customerName, request.customerPhone, request.productName));
  return (
    <Page title={`Service desk (${shown.length})`} source={{ loaded: loaded.services, error: errors.services }} actions={<span className="live">Live</span>}>
      <div className="filters">
        <Search value={search} onChange={setSearch} placeholder="Search request ID, customer or product" />
        <Select label="Status" value={status} onChange={setStatus} options={SERVICE_STATUS} />
        <Select label="Type" value={type} onChange={setType} options={Object.fromEntries(SERVICE_TYPES.map((name) => [name, name]))} />
      </div>
      {shown.length ? (
        <div className="cards">
          {shown.map((request) => (
            <article className="card" key={request.id}>
              <header><h3>{request.requestId}</h3><Badge status={request.status} label={SERVICE_STATUS[request.status]} /></header>
              <dl>
                <Detail label="Service">{request.serviceType}</Detail>
                <Detail label="Product">{request.productName}</Detail>
                <Detail label="Issue">{request.issue}</Detail>
                <Detail label="Preferred date">{request.preferredDate}</Detail>
                <Detail label="Customer">{request.customerName}<br />+91 {request.customerPhone}<br />{request.customerEmail}</Detail>
                <Detail label="Address">{formatAddress(request.address)}</Detail>
                <Detail label="Requested">{formatDate(request.createdAt)}</Detail>
                {request.status === 'completed' ? <Detail label="Completed">{formatDate(request.statusHistory.at(-1).at)}</Detail> : null}
              </dl>
              <StatusActions current={request.status} transitions={SERVICE_TRANSITIONS} labels={SERVICE_STATUS}
                onChange={(next) => act('serviceStatus', { requestId: request.id, status: next }, `${request.id} is now ${SERVICE_STATUS[next].toLowerCase()}`)} />
            </article>
          ))}
        </div>
      ) : <Empty>No service requests to show.</Empty>}
    </Page>
  );
}
