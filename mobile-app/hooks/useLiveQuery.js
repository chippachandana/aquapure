import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../firebase';

// Subscribes to a collection and unsubscribes on unmount. With ownerField, only
// this user's documents are requested, which the security rules require.
export function useLiveQuery(name, ownerField, uid) {
  const [state, setState] = useState({ data: [], loading: true, error: '' });
  useEffect(() => {
    const source = collection(db, name);
    return onSnapshot(
      ownerField ? query(source, where(ownerField, '==', uid)) : source,
      (snapshot) => setState({
        data: snapshot.docs.map((item) => ({ ...item.data(), id: item.id })), loading: false, error: '',
      }),
      (error) => setState((previous) => ({ ...previous, loading: false, error: error.message }))
    );
  }, [name, ownerField, uid]);
  return state;
}
