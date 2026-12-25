import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo } from 'expo';
import * as Device from 'expo-device';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from '../firebase';

// Expo Go cannot receive remote push on Android, so the module is only loaded
// in a real build. The in-app inbox works everywhere.
export const pushSupported = Platform.OS === 'android' && !isRunningInExpoGo();
const Notifications = pushSupported ? require('expo-notifications') : null;

Notifications?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

const DEVICE_KEY = 'aquapure.deviceId';

async function deviceRef(uid) {
  let id = await AsyncStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_KEY, id);
  }
  return doc(db, 'users', uid, 'devices', id);
}

async function saveToken(uid, token) {
  await setDoc(await deviceRef(uid), { token, platform: Platform.OS, updatedAt: serverTimestamp() });
}

// Asks for permission, stores the FCM token and keeps it current. Returns a cleanup.
export function startPush(uid, onOpen) {
  if (!Notifications || !Device.isDevice) return () => {};
  const subscriptions = [
    Notifications.addPushTokenListener(({ data }) => saveToken(uid, data).catch(console.warn)),
    Notifications.addNotificationResponseReceivedListener((response) => onOpen(response.notification.request.content.data)),
  ];
  (async () => {
    // Android 13+ only shows the permission prompt once a channel exists.
    await Notifications.setNotificationChannelAsync('orders', {
      name: 'Orders and services', importance: Notifications.AndroidImportance.HIGH,
    });
    const { granted } = await Notifications.requestPermissionsAsync();
    if (granted) await saveToken(uid, (await Notifications.getDevicePushTokenAsync()).data);
  })().catch((error) => console.warn('Push registration failed:', error.message));
  return () => subscriptions.forEach((subscription) => subscription.remove());
}

// Called before logout so the next person using this phone gets no private alerts.
export async function stopPush(uid) {
  if (!Notifications) return;
  try {
    await deleteDoc(await deviceRef(uid));
  } catch (error) {
    console.warn('Could not remove push token:', error.message);
  }
}
