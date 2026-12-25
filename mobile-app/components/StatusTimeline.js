import React from 'react';
import { Text, View } from 'react-native';
import { makeStyles } from '../theme';
import { formatDate } from '../utils/format';

export default function StatusTimeline({ history = [], labels }) {
  const styles = useStyles();
  return history.map((entry, index) => {
    const latest = index === history.length - 1;
    return (
      <View key={`${entry.status}-${index}`} style={styles.row}>
        <View style={[styles.dot, latest && styles.dotLatest]} />
        <View>
          <Text style={[styles.label, latest && styles.latest]}>{labels[entry.status] || entry.status}</Text>
          <Text style={styles.time}>{formatDate(entry.at)}</Text>
        </View>
      </View>
    );
  });
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 4, backgroundColor: c.disabled },
  dotLatest: { backgroundColor: c.primary },
  label: { color: c.text },
  latest: { fontWeight: 'bold' },
  time: { color: c.muted, fontSize: 12 },
}));
