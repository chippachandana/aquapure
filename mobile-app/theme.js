import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

const light = {
  header: '#075985', primary: '#0284C7', onPrimary: '#FFFFFF', headerText: '#BAE6FD',
  background: '#F1F5F9', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#CBD5E1',
  accent: '#075985', soft: '#DBEAFE', input: '#F8FAFC', disabled: '#94A3B8',
  success: '#15803D', successSoft: '#DCFCE7', warning: '#92400E', warningSoft: '#FEF3C7', danger: '#DC2626', dangerSoft: '#FEE2E2',
};
const dark = {
  header: '#0C2D48', primary: '#0EA5E9', onPrimary: '#FFFFFF', headerText: '#BAE6FD',
  background: '#0B1220', card: '#16213A', text: '#F1F5F9', muted: '#9FB0C8', border: '#334155',
  accent: '#7DD3FC', soft: '#1E3A5F', input: '#0F1A30', disabled: '#475569',
  success: '#86EFAC', successSoft: '#14532D', warning: '#FDE68A', warningSoft: '#5B3A0B', danger: '#FCA5A5', dangerSoft: '#5F1D1D',
};

const KEY = 'aquapure.theme';
const ThemeContext = createContext({ colors: light, isDark: false, toggle: () => {} });

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((saved) => setIsDark(saved === 'dark')).catch(() => {});
  }, []);
  const value = useMemo(() => ({
    isDark,
    colors: isDark ? dark : light,
    toggle: () => {
      setIsDark(!isDark);
      AsyncStorage.setItem(KEY, isDark ? 'light' : 'dark').catch(() => {});
    },
  }), [isDark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// const useStyles = makeStyles((colors) => ({ ... }))
export function makeStyles(factory) {
  const cache = new Map();
  return () => {
    const { colors } = useTheme();
    if (!cache.has(colors)) cache.set(colors, StyleSheet.create(factory(colors)));
    return cache.get(colors);
  };
}
