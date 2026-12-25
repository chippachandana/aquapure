import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { adminAction } from './api.js';
import { db } from './firebase.js';

const SOURCES = {
  orders: () => query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(500)),
  dealers: () => query(collection(db, 'users'), where('role', '==', 'dealer')),
  services: () => query(collection(db, 'serviceRequests'), orderBy('createdAt', 'desc'), limit(500)),
  products: () => query(collection(db, 'products'), orderBy('id')),
  posts: () => query(collection(db, 'instagramPosts'), orderBy('claimedAt', 'desc'), limit(60)),
};
const EMPTY = Object.fromEntries(Object.keys(SOURCES).map((name) => [name, []]));
const DataContext = createContext(null);

// One live Firestore listener per collection, shared by every page.
export function DataProvider({ children }) {
  const [data, setData] = useState(EMPTY);
  const [loaded, setLoaded] = useState({});
  const [errors, setErrors] = useState({});
  const [fresh, setFresh] = useState(() => new Set());
  const [toasts, setToasts] = useState([]);
  const nextToast = useRef(1);

  const toast = useCallback((message, tone = 'info') => {
    const id = nextToast.current++;
    setToasts((previous) => [...previous, { id, message, tone }]);
    setTimeout(() => setToasts((previous) => previous.filter((item) => item.id !== id)), 7000);
  }, []);

  useEffect(() => {
    const stops = Object.entries(SOURCES).map(([name, build]) => {
      let first = true;
      return onSnapshot(build(), (snapshot) => {
        setData((previous) => ({ ...previous, [name]: snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })) }));
        setLoaded((previous) => ({ ...previous, [name]: true }));
        setErrors((previous) => ({ ...previous, [name]: '' }));
        // Announce orders that arrive while the dashboard is open.
        if (name === 'orders' && !first) {
          const added = snapshot.docChanges().filter((change) => change.type === 'added').map((change) => change.doc.id);
          if (added.length) setFresh((previous) => new Set([...previous, ...added]));
          added.forEach((id) => toast(`New order ${id}`, 'success'));
        }
        first = false;
      }, (error) => {
        setLoaded((previous) => ({ ...previous, [name]: true }));
        setErrors((previous) => ({ ...previous, [name]: error.message }));
      });
    });
    return () => stops.forEach((stop) => stop());
  }, [toast]);

  const act = useCallback(async (action, body, success) => {
    try {
      await adminAction(action, body);
      toast(success, 'success');
      return true;
    } catch (error) {
      toast(error.message, 'error');
      return false;
    }
  }, [toast]);

  const value = useMemo(() => ({ ...data, loaded, errors, fresh, act }), [data, loaded, errors, fresh, act]);
  return (
    <DataContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((item) => <div key={item.id} className={`toast ${item.tone}`}>{item.message}</div>)}
      </div>
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
