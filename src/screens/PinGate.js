// Asks for the 4-digit parent PIN. Makes one the first time.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BackButton, Screen, s } from '../ui';

export default function PinGate({ settings, onSaveSettings, onSuccess, onCancel, reason }) {
  const creating = !settings.pin;
  const [step, setStep] = useState(creating ? 'new' : 'check');
  const [first, setFirst] = useState('');
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');

  const titles = {
    check: 'Grown-ups only: enter the PIN',
    new: 'Make a 4-digit parent PIN',
    confirm: 'Type the PIN one more time',
  };

  const done = (code) => {
    if (step === 'check') {
      if (code === settings.pin) onSuccess();
      else {
        setMsg('That PIN is not right. Try again.');
        setPin('');
      }
    } else if (step === 'new') {
      setFirst(code);
      setPin('');
      setMsg('');
      setStep('confirm');
    } else {
      if (code === first) {
        onSaveSettings({ ...settings, pin: code });
        onSuccess();
      } else {
        setMsg("Those didn't match. Start over.");
        setPin('');
        setFirst('');
        setStep('new');
      }
    }
  };

  const press = (k) => {
    if (k === '⌫') return setPin((x) => x.slice(0, -1));
    if (k === '') return;
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) setTimeout(() => done(next), 120);
  };

  return (
    <Screen>
      <BackButton onPress={onCancel} />
      <Text style={[s.title, { marginTop: 10 }]}>🔒 {titles[step]}</Text>
      {reason ? <Text style={[s.note, { marginBottom: 8 }]}>{reason}</Text> : null}
      <View style={st.dots}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[st.dot, { backgroundColor: i < pin.length ? '#333' : '#fff' }]} />
        ))}
      </View>
      <Text style={[s.note, { color: '#C62828', minHeight: 24 }]}>{msg}</Text>
      <View style={st.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => (
          <Pressable key={i} onPress={() => press(k)} style={[st.key, k === '' && { opacity: 0 }]}>
            <Text style={st.keyText}>{k}</Text>
          </Pressable>
        ))}
      </View>
      {creating ? (
        <Text style={[s.note, { marginTop: 10 }]}>Pick a PIN your kid won't guess. It lives on this device only.</Text>
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginVertical: 16 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: '#333' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
  key: { width: '31%', height: 70, borderRadius: 18, backgroundColor: '#fff', borderWidth: 2, borderColor: '#999', marginBottom: 10, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 30, fontWeight: '800', color: '#333' },
});
