import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

// The cart survives restarts and is stored per account.
export function useCart(uid) {
  const key = `aquapure.cart.${uid}`;
  const [cart, setCart] = useState({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((saved) => { if (saved) setCart(JSON.parse(saved)); })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [key]);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(key, JSON.stringify(cart)).catch(() => {});
  }, [cart, key, loaded]);

  return [cart, setCart];
}
