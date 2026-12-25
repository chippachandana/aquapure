import { onIdTokenChanged, signOut } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { DataProvider, useData } from './data.jsx';
import { auth } from './firebase.js';
import Dashboard from './pages/Dashboard.jsx';
import Dealers from './pages/Dealers.jsx';
import Instagram from './pages/Instagram.jsx';
import Login from './pages/Login.jsx';
import Orders from './pages/Orders.jsx';
import Products from './pages/Products.jsx';
import Service from './pages/Service.jsx';

function Shell({ email }) {
  const { dealers, services } = useData();
  const pending = dealers.filter((dealer) => dealer.status === 'pending').length;
  const requested = services.filter((request) => request.status === 'requested').length;
  const links = [
    ['/', '📊', 'Dashboard'], ['/orders', '📦', 'Orders'], ['/dealers', '🤝', 'Dealers', pending],
    ['/service', '🔧', 'Service desk', requested], ['/products', '💧', 'Products'], ['/instagram', '📸', 'Instagram'],
  ];
  return (
    <div className="shell">
      <aside>
        <div className="brand">💧 AquaPure</div>
        <nav>{links.map(([to, icon, label, count]) => (
          <NavLink key={to} to={to} end={to === '/'}><span aria-hidden="true">{icon}</span> {label}{count ? <span className="count">{count}</span> : null}</NavLink>
        ))}</nav>
        <div className="account"><span>{email}</span><button type="button" className="secondary" onClick={() => signOut(auth)}>Log out</button></div>
      </aside>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/dealers" element={<Dealers />} />
          <Route path="/service" element={<Service />} />
          <Route path="/products" element={<Products />} />
          <Route path="/instagram" element={<Instagram />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

// Hiding pages is only for convenience. Firestore rules and the API both check
// the admin claim themselves.
export default function App() {
  const [session, setSession] = useState({ state: 'loading' });
  useEffect(() => onIdTokenChanged(auth, async (user) => {
    if (!user) return setSession({ state: 'out' });
    try {
      const { claims } = await user.getIdTokenResult();
      setSession({ state: claims.admin === true ? 'admin' : 'denied', email: user.email });
    } catch {
      setSession({ state: 'out' });
    }
  }), []);

  if (session.state === 'loading') return <p className="empty">Loading...</p>;
  if (session.state === 'out') return <Login />;
  if (session.state === 'denied') {
    return (
      <main className="login"><div className="panel">
        <h1>Access denied</h1>
        <p>{session.email} is not an administrator account.</p>
        <button type="button" onClick={() => signOut(auth)}>Use another account</button>
      </div></main>
    );
  }
  return <BrowserRouter><DataProvider><Shell email={session.email} /></DataProvider></BrowserRouter>;
}
