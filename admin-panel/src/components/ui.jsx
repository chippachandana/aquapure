import { useEffect, useRef, useState } from 'react';

const TONES = {
  delivered: 'good', completed: 'good', paid: 'good', approved: 'good', published: 'good',
  cancelled: 'bad', failed: 'bad', rejected: 'bad',
  awaiting_payment: 'warn', pending: 'warn', refund_due: 'warn', requested: 'warn', needs_review: 'warn',
};
export const Badge = ({ status, label }) => <span className={`badge ${TONES[status] || 'info'}`}>{label || status}</span>;

export function Page({ title, source, children, actions }) {
  return (
    <>
      <header className="page-head"><h1>{title}</h1>{actions}</header>
      {source?.error ? <p className="alert">Could not load data: {source.error}</p> : null}
      {source && !source.loaded ? <p className="empty">Loading...</p> : children}
    </>
  );
}

export const Empty = ({ children }) => <p className="empty">{children}</p>;

export const Search = ({ value, onChange, placeholder }) => (
  <input className="search" type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
);

export const Select = ({ label, value, onChange, options }) => (
  <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
    <option value="">{label}: All</option>
    {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select>
);

// Shows only the status changes the server will accept.
export function StatusActions({ current, transitions, labels, onChange }) {
  const [busy, setBusy] = useState('');
  const next = transitions[current] || [];
  if (!next.length) return <span className="muted">No further action</span>;
  return (
    <div className="actions">
      {next.map((status) => (
        <button key={status} type="button" disabled={Boolean(busy)} className={status === 'cancelled' ? 'danger' : ''}
          onClick={async () => {
            if (status === 'cancelled' && !window.confirm('Cancel this? It cannot be undone.')) return;
            setBusy(status);
            await onChange(status);
            setBusy('');
          }}>
          {busy === status ? 'Saving...' : status === 'cancelled' ? 'Cancel' : `Mark ${labels[status].toLowerCase()}`}
        </button>
      ))}
    </div>
  );
}

export function Drawer({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="drawer" onClose={onClose} onClick={(event) => event.target === ref.current && ref.current.close()}>
      <div className="drawer-body">
        <header className="page-head"><h2>{title}</h2><button type="button" className="plain" onClick={() => ref.current.close()} aria-label="Close">✕</button></header>
        {children}
      </div>
    </dialog>
  );
}

export const Detail = ({ label, children }) => <div className="detail"><dt>{label}</dt><dd>{children}</dd></div>;

export function Delivery({ items }) {
  return items.map((item) => (
    <div key={item.id} className="delivery">
      <strong>{item.title}</strong>
      {['push', 'email', 'sms'].map((channel) => (
        <span key={channel} title={item.delivery?.[channel]?.reason || ''}>{channel}: {item.delivery?.[channel]?.status || '-'}</span>
      ))}
    </div>
  ));
}
