import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Switch, Text, View } from 'react-native';
import AddressForm from '../components/AddressForm';
import { Badge, Button, Card, Field, Screen } from '../components/ui';
import { auth, db } from '../firebase';
import { pushSupported, stopPush } from '../services/notifications';
import { makeStyles, useTheme } from '../theme';
import { addressErrors, cleanPhone, contactErrors, emptyAddress, trimAddress } from '../utils/validation';

export default function ProfileScreen({ profile, uid, isDealer, onBack }) {
  const styles = useStyles();
  const { isDark, toggle, colors } = useTheme();
  const [name, setName] = useState(profile.name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState({ ...emptyAddress, ...profile.address });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const contact = contactErrors({ name, phone, email: profile.email });
    const found = { ...addressErrors(address), ...(contact.name && { name: contact.name }), ...(contact.phone && { phone: contact.phone }) };
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, 'users', uid), { name: name.trim(), phone: cleanPhone(phone), address: trimAddress(address) });
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (error) {
      Alert.alert('Not saved', error.message);
    }
    setBusy(false);
  };

  const logout = () => Alert.alert('Logout', 'Do you want to log out?', [
    { text: 'Stay', style: 'cancel' },
    { text: 'Logout', style: 'destructive', onPress: async () => { await stopPush(uid); await signOut(auth); } },
  ]);

  return (
    <Screen title="My Profile" onBack={onBack}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card title="Personal information">
            {isDealer ? <View style={styles.badge}><Badge status="approved" label="Approved dealer" /></View> : null}
            <Field label="Registered email" value={profile.email} editable={false} />
            <Field label="Full name" value={name} onChangeText={setName} error={errors.name} maxLength={80} />
            <Field label="Mobile number" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" maxLength={15} />
          </Card>
          <Card title="Default delivery address"><AddressForm value={address} onChange={setAddress} errors={errors} /></Card>
          <Button label="Save Profile" onPress={save} loading={busy} style={styles.gap} />
          <Card title="Settings">
            <View style={styles.row}>
              <Text style={styles.text}>Dark mode</Text>
              <Switch value={isDark} onValueChange={toggle} trackColor={{ true: colors.primary, false: colors.border }} accessibilityLabel="Dark mode" />
            </View>
            {!pushSupported ? <Text style={styles.hint}>Push notifications need the installed AquaPure app. Expo Go only shows the in-app inbox.</Text> : null}
          </Card>
          <Button kind="danger" label="Logout" onPress={logout} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  content: { padding: 14, paddingBottom: 40 },
  badge: { marginBottom: 12 },
  gap: { marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  text: { color: c.text, fontSize: 15 },
  hint: { color: c.muted, marginTop: 10, fontSize: 13 },
}));
