import { doc, updateDoc } from 'firebase/firestore';
import React from 'react';
import { FlatList, Text, TouchableOpacity } from 'react-native';
import { Empty, Screen } from '../components/ui';
import { db } from '../firebase';
import { makeStyles } from '../theme';
import { formatDate } from '../utils/format';

export default function NotificationsScreen({ items, loading, onBack, onOpen }) {
  const styles = useStyles();
  const open = (item) => {
    if (!item.read) updateDoc(doc(db, 'notifications', item.id), { read: true }).catch(console.warn);
    onOpen(item);
  };
  return (
    <Screen title="Notifications" onBack={onBack}>
      <FlatList data={items} keyExtractor={(item) => item.id} contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.card, !item.read && styles.unread]} onPress={() => open(item)} accessibilityRole="button">
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Empty loading={loading} icon="🔔" title="No notifications yet" message="Order and service updates will appear here." />} />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: { padding: 14, flexGrow: 1 },
  card: { backgroundColor: c.card, borderRadius: 12, padding: 14, marginBottom: 10 },
  unread: { borderLeftWidth: 4, borderLeftColor: c.primary },
  title: { color: c.text, fontWeight: 'bold', fontSize: 15 },
  body: { color: c.text, marginVertical: 6, lineHeight: 20 },
  date: { color: c.muted, fontSize: 12 },
}));
