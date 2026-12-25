import * as Location from 'expo-location';
import React, { useMemo, useRef, useState } from 'react';
import { Alert, Modal, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { API_URL } from '../services/api';
import { addressFromCoordinates, searchPlace } from '../services/geocoding';
import { makeStyles } from '../theme';
import { Button, Field, Screen } from './ui';

const CHENNAI = { latitude: 13.0213, longitude: 80.2231 };

// Leaflet + OpenStreetMap tiles in a WebView: no API key or billing needed.
const mapHtml = ({ latitude, longitude }) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div><script>
var map = L.map('map').setView([${latitude}, ${longitude}], 15);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
var marker = L.marker([${latitude}, ${longitude}], { draggable: true }).addTo(map);
function send(point) { window.ReactNativeWebView.postMessage(JSON.stringify({ latitude: point.lat, longitude: point.lng })); }
function moveTo(lat, lng) { marker.setLatLng([lat, lng]); map.setView([lat, lng], 17); }
map.on('click', function (event) { marker.setLatLng(event.latlng); send(event.latlng); });
marker.on('dragend', function () { send(marker.getLatLng()); });
</script></body></html>`;

export default function MapPicker({ visible, initial, onClose, onPick }) {
  const styles = useStyles();
  const web = useRef(null);
  const start = initial?.latitude != null ? { latitude: initial.latitude, longitude: initial.longitude } : CHENNAI;
  const [point, setPoint] = useState(start);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState('');
  // The page is built once; later moves are sent to it as commands.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const source = useMemo(() => ({ html: mapHtml(start), baseUrl: API_URL || 'https://localhost' }), [visible]);

  const move = (next) => {
    setPoint(next);
    web.current?.injectJavaScript(`moveTo(${next.latitude}, ${next.longitude}); true;`);
  };

  const run = async (name, task) => {
    setBusy(name);
    try {
      await task();
    } catch (error) {
      Alert.alert('Map', error.message);
    } finally {
      setBusy('');
    }
  };

  const locate = () => run('locate', async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) throw new Error('Location permission was not given. You can still tap the map.');
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    move({ latitude: coords.latitude, longitude: coords.longitude });
  });
  const find = () => run('find', async () => { if (search.trim()) move(await searchPlace(search.trim())); });
  const confirm = () => run('confirm', async () => {
    onPick(await addressFromCoordinates(point.latitude, point.longitude));
    onClose();
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Screen title="Choose delivery location" onBack={onClose}>
        <View style={styles.search}>
          <Field label="Search area or landmark" value={search} onChangeText={setSearch}
            placeholder="e.g. Saidapet, Chennai" returnKeyType="search" onSubmitEditing={find} />
          <View style={styles.buttons}>
            <Button kind="secondary" label="Search" onPress={find} loading={busy === 'find'} style={styles.flex} />
            <Button kind="secondary" label="📍 My location" onPress={locate} loading={busy === 'locate'} style={styles.flex} />
          </View>
        </View>
        <WebView
          ref={web} source={source} style={styles.flex} originWhitelist={['*']}
          onMessage={(event) => {
            try {
              const next = JSON.parse(event.nativeEvent.data);
              if (Number.isFinite(next.latitude) && Number.isFinite(next.longitude)) setPoint(next);
            } catch { /* ignore anything that is not our message */ }
          }}
        />
        <View style={styles.footer}>
          <Text style={styles.hint}>Tap the map or drag the pin to your door.</Text>
          <Button label="Use this location" onPress={confirm} loading={busy === 'confirm'} />
        </View>
      </Screen>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  search: { padding: 14, backgroundColor: c.card },
  buttons: { flexDirection: 'row', gap: 10 },
  footer: { padding: 14, paddingBottom: 30, backgroundColor: c.card },
  hint: { color: c.muted, textAlign: 'center', marginBottom: 10 },
}));
