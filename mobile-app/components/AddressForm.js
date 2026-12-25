import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { makeStyles } from '../theme';
import MapPicker from './MapPicker';
import { Button, Field } from './ui';

export default function AddressForm({ value, onChange, errors = {} }) {
  const styles = useStyles();
  const [mapOpen, setMapOpen] = useState(false);
  const field = (key) => ({
    value: value[key] || '', error: errors[key], onChangeText: (text) => onChange({ ...value, [key]: text }),
  });

  return (
    <View>
      <Button kind="secondary" label="🗺️  Pick address on map" onPress={() => setMapOpen(true)} style={styles.map} />
      {value.latitude != null ? (
        <Text style={styles.pin}>📍 Location pinned ({value.latitude.toFixed(4)}, {value.longitude.toFixed(4)})</Text>
      ) : null}
      <Field label="House number and street" placeholder="12, Lake View Road" {...field('line1')} />
      <Field label="Area" placeholder="Saidapet" {...field('area')} />
      <View style={styles.row}>
        <Field style={styles.flex} label="City" placeholder="Chennai" {...field('city')} />
        <Field style={styles.flex} label="PIN code" placeholder="600015" keyboardType="number-pad" maxLength={6} {...field('pincode')} />
      </View>
      <Field label="State" placeholder="Tamil Nadu" {...field('state')} />
      {mapOpen ? (
        <MapPicker
          visible initial={value} onClose={() => setMapOpen(false)}
          onPick={(found) => onChange({
            ...found,
            // Keep what the customer typed wherever the map has no answer.
            line1: found.line1 || value.line1, area: found.area || value.area, city: found.city || value.city,
            state: found.state || value.state, pincode: found.pincode || value.pincode,
          })}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  map: { marginBottom: 12 },
  pin: { color: c.success, marginBottom: 12, fontSize: 13 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
}));
