import React from 'react';
import { ActivityIndicator, StatusBar, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme';

export function Screen({ title, onBack, right, children }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.header} />
      {title ? (
        <View style={styles.header}>
          {onBack ? (
            <TouchableOpacity onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
              <Text style={styles.back}>‹</Text>
            </TouchableOpacity>
          ) : null}
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {right}
        </View>
      ) : null}
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

export function Button({ label, onPress, loading, disabled, kind = 'primary', style }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const blocked = loading || disabled;
  return (
    <TouchableOpacity
      style={[styles.button, styles[kind], blocked && kind === 'primary' && styles.disabled, style]}
      onPress={onPress} disabled={blocked}
      accessibilityRole="button" accessibilityState={{ disabled: Boolean(blocked), busy: Boolean(loading) }}
    >
      {loading ? <ActivityIndicator color={kind === 'primary' ? colors.onPrimary : colors.accent} />
        : <Text style={[styles.buttonText, styles[`${kind}Text`]]}>{label}</Text>}
    </TouchableOpacity>
  );
}

export function Field({ label, error, style, ...input }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, input.multiline && styles.multiline, input.editable === false && styles.readOnly, error && styles.inputError]}
        placeholderTextColor={colors.muted} accessibilityLabel={label} {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Card({ title, children, style }) {
  const styles = useStyles();
  return (
    <View style={[styles.card, style]}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Row({ label, value, strong }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={strong ? styles.strong : styles.muted}>{label}</Text>
      <Text style={[strong ? styles.strong : styles.text, styles.rowValue]}>{value}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }) {
  const styles = useStyles();
  return (
    <TouchableOpacity style={[styles.chip, selected && styles.chipSelected]} onPress={onPress}
      accessibilityRole="button" accessibilityState={{ selected: Boolean(selected) }}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const TONES = {
  delivered: 'success', completed: 'success', paid: 'success', approved: 'success',
  cancelled: 'danger', failed: 'danger', rejected: 'danger',
  awaiting_payment: 'warning', pending: 'warning', refund_due: 'warning',
};

export function Badge({ status, label }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tone = TONES[status];
  return (
    <Text style={[styles.badge, { backgroundColor: tone ? colors[`${tone}Soft`] : colors.soft, color: tone ? colors[tone] : colors.accent }]}>
      {label}
    </Text>
  );
}

export function Notice({ tone = 'warning', children }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return <Text style={[styles.notice, { backgroundColor: colors[`${tone}Soft`], color: colors[tone] }]}>{children}</Text>;
}

export function Empty({ icon, title, message, loading, action }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      {loading ? <ActivityIndicator size="large" color={colors.primary} /> : (
        <>
          <Text style={styles.emptyIcon}>{icon}</Text>
          <Text style={styles.emptyTitle}>{title}</Text>
          {message ? <Text style={styles.emptyText}>{message}</Text> : null}
          {action}
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.header },
  body: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14, backgroundColor: c.header },
  back: { color: '#FFFFFF', fontSize: 34, lineHeight: 36 },
  title: { flex: 1, color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  button: { minHeight: 48, paddingHorizontal: 18, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: c.primary },
  secondary: { borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  danger: { borderWidth: 1, borderColor: c.danger },
  disabled: { backgroundColor: c.disabled },
  buttonText: { fontSize: 16, fontWeight: 'bold' },
  primaryText: { color: c.onPrimary },
  secondaryText: { color: c.accent },
  dangerText: { color: c.danger },
  label: { color: c.text, fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { backgroundColor: c.input, borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 12, fontSize: 15, color: c.text, marginBottom: 12 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  readOnly: { color: c.muted },
  inputError: { borderColor: c.danger, marginBottom: 4 },
  error: { color: c.danger, fontSize: 12, marginBottom: 10 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 16, marginBottom: 14, elevation: 1 },
  cardTitle: { color: c.text, fontSize: 17, fontWeight: 'bold', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, marginBottom: 8 },
  rowValue: { flexShrink: 1, textAlign: 'right' },
  text: { color: c.text },
  muted: { color: c.muted },
  strong: { color: c.text, fontSize: 17, fontWeight: 'bold' },
  chip: { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  chipSelected: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { color: c.text, fontWeight: '600' },
  chipTextSelected: { color: c.onPrimary },
  badge: { alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, fontWeight: 'bold' },
  notice: { overflow: 'hidden', borderRadius: 10, padding: 12, marginBottom: 14, lineHeight: 20 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 260 },
  emptyIcon: { fontSize: 54 },
  emptyTitle: { color: c.text, fontSize: 20, fontWeight: 'bold', marginTop: 12, textAlign: 'center' },
  emptyText: { color: c.muted, textAlign: 'center', marginTop: 8, marginBottom: 18, lineHeight: 20 },
}));
