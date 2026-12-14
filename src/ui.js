// Shared buttons, layout, and styles.
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export function BigButton({ label, sub, color, onPress, disabled, style, textStyle }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.bigBtn,
        { backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        pressed && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      <Text style={[s.bigBtnText, textStyle]}>{label}</Text>
      {sub ? <Text style={s.bigBtnSub}>{sub}</Text> : null}
    </Pressable>
  );
}

export function SmallButton({ label, color = '#607D8B', onPress, style, disabled, outline }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.smallBtn,
        outline ? { borderColor: color, borderWidth: 3, backgroundColor: '#fff' } : { backgroundColor: color },
        { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}
    >
      <Text style={[s.smallBtnText, { color: outline ? color : '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function BackButton({ onPress, label = '‹ Back' }) {
  return (
    <Pressable onPress={onPress} hitSlop={16} style={s.back}>
      <Text style={s.backText}>{label}</Text>
    </Pressable>
  );
}

export function Screen({ children, bg = '#FFF8E7' }) {
  return (
    <View style={[s.root, { backgroundColor: bg }]}>
      <StatusBar style="dark" />
      <View style={s.inner}>{children}</View>
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

// A row of choices where one is picked, like 5 / 10 / 15 / 20.
export function Chips({ options, value, onPick, color = '#00897B', format = (x) => String(x) }) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={String(o)}
            onPress={() => onPick(o)}
            style={[s.chip, { borderColor: color, backgroundColor: on ? color : '#fff' }]}
          >
            <Text style={[s.chipText, { color: on ? '#fff' : color }]}>{format(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// An on/off row with a label.
export function ToggleRow({ label, on, onPress, color = '#00897B' }) {
  return (
    <Pressable onPress={onPress} style={s.toggleRow}>
      <Text style={s.toggleLabel}>{label}</Text>
      <View style={[s.switch, { backgroundColor: on ? color : '#ccc' }]}>
        <View style={[s.knob, { alignSelf: on ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 20 : 60,
    paddingBottom: 24,
  },
  scroll: { paddingBottom: 40 },
  hello: { fontSize: 36, fontWeight: '800', color: '#333' },
  title: { fontSize: 28, fontWeight: '800', color: '#333', marginBottom: 14, textAlign: 'center' },
  h2: { fontSize: 22, fontWeight: '800', color: '#333', marginTop: 18, marginBottom: 8 },
  label: { fontSize: 22, fontWeight: '700', color: '#333', marginTop: 18, marginBottom: 10 },
  body: { fontSize: 18, color: '#333' },
  note: { fontSize: 16, color: '#666', textAlign: 'center' },
  example: { fontSize: 18, color: '#444', textAlign: 'center', marginTop: 8, fontStyle: 'italic' },
  bigBtn: {
    borderRadius: 22,
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  bigBtnText: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center' },
  bigBtnSub: { color: '#fff', fontSize: 16, marginTop: 4, textAlign: 'center', opacity: 0.95 },
  smallBtn: { borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  smallBtnText: { fontSize: 17, fontWeight: '800' },
  back: { paddingVertical: 6, alignSelf: 'flex-start' },
  backText: { fontSize: 20, fontWeight: '700', color: '#555' },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginVertical: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 3, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 14 },
  chipText: { fontSize: 18, fontWeight: '800' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  toggleLabel: { fontSize: 19, fontWeight: '600', color: '#333', flex: 1 },
  switch: { width: 56, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center' },
  knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
