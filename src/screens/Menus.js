import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import { OPS, usableNumbers } from '../problems';
import { getModes } from '../modes';
import RangeSlider from '../RangeSlider';
import { BigButton, BackButton, Screen, SmallButton, s } from '../ui';

export function Home({ name, onName, settings, points, today, streak, trickyCount, onPick, onTricky, onStats, onRewards, onParent }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const askName = name === '' || editing;
  const ops = Object.entries(OPS).filter(([key]) => settings.ops[key]);
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {askName ? (
          <View style={st.nameBox}>
            <Text style={s.label}>What's your name?</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Type your name"
              style={st.nameInput}
              autoFocus
              onSubmitEditing={() => { if (draft.trim()) { onName(draft.trim()); setEditing(false); } }}
            />
            <BigButton
              label="Let's go!"
              color="#FB8C00"
              disabled={!draft.trim()}
              onPress={() => { onName(draft.trim()); setEditing(false); }}
            />
          </View>
        ) : (
          <View style={s.row}>
            <Pressable onLongPress={() => { setDraft(name); setEditing(true); }} delayLongPress={800} style={{ flex: 1 }}>
              <Text style={s.hello}>Hi {name}! 👋</Text>
            </Pressable>
            <Pressable onPress={onRewards} style={st.points}>
              <Text style={st.pointsText}>⭐ {points}</Text>
            </Pressable>
          </View>
        )}
        {!askName ? (
          <View style={st.goalBox}>
            <View style={s.row}>
              <Text style={st.goalText}>
                {today.met ? "🎯 Today's goal: done! 🎉" : `🎯 Today's goal: ${today.right} of ${today.goal}`}
              </Text>
              <Text style={st.goalText}>{streak > 0 ? `🔥 ${streak} day${streak === 1 ? '' : 's'}` : ''}</Text>
            </View>
            <View style={st.goalBg}>
              <View style={[st.goalFill, { width: `${Math.min(100, (today.right / Math.max(1, today.goal)) * 100)}%` }]} />
            </View>
          </View>
        ) : null}
        <Text style={[s.title, { marginTop: 10 }]}>What do you want to practice?</Text>
        {ops.map(([key, op]) => (
          <BigButton key={key} label={`${op.symbol}  ${op.label}`} color={op.color} onPress={() => onPick(key)} textStyle={{ fontSize: 30 }} />
        ))}
        {trickyCount > 0 ? (
          <BigButton
            label={`🏆 My Tricky ${trickyCount}`}
            sub="Practice the ones that are hardest for you"
            color="#C62828"
            onPress={onTricky}
          />
        ) : null}
        <View style={st.bottomRow}>
          <BigButton label="📊 My Stats" color="#00897B" onPress={onStats} style={{ flex: 1 }} textStyle={{ fontSize: 20 }} />
          <View style={{ width: 12 }} />
          <BigButton label="🎁 Rewards" color="#8E24AA" onPress={onRewards} style={{ flex: 1 }} textStyle={{ fontSize: 20 }} />
        </View>
        <Pressable onPress={onParent} style={st.parent} hitSlop={10}>
          <Text style={st.parentText}>🔒 Parent</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

export function Setup({ op, numbers, min, max, onChange, onNext, onBack }) {
  const info = OPS[op];
  const usable = usableNumbers(op, numbers);
  const toggle = (n) => {
    const next = numbers.includes(n) ? numbers.filter((x) => x !== n) : [...numbers, n].sort((a, b) => a - b);
    onChange(next, min, max);
  };
  const all = numbers.length === 10;
  const sampleN = usable[0] ?? 8;
  const example =
    op === 'add' ? `${sampleN} + ${min} up to ${sampleN} + ${max}`
    : op === 'sub' ? `${sampleN + min} − ${sampleN} up to ${sampleN + max} − ${sampleN}`
    : op === 'mul' ? `${sampleN} × ${min} up to ${sampleN} × ${max}`
    : `${sampleN * min} ÷ ${sampleN} up to ${sampleN * max} ÷ ${sampleN}`;

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll}>
        <BackButton onPress={onBack} />
        <Text style={[s.title, { color: info.dark }]}>{info.symbol} {info.label}</Text>

        <Text style={s.label}>Which numbers?</Text>
        <View style={st.grid}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const on = numbers.includes(n);
            const blocked = op === 'div' && n === 0;
            return (
              <Pressable
                key={n}
                disabled={blocked}
                onPress={() => toggle(n)}
                style={[st.numToggle, { borderColor: info.color, backgroundColor: on ? info.color : '#fff', opacity: blocked ? 0.25 : 1 }]}
              >
                <Text style={[st.numToggleText, { color: on ? '#fff' : info.dark }]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={s.row}>
          <SmallButton
            label="Select all"
            color={info.dark}
            outline={!all}
            onPress={() => onChange([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], min, max)}
            style={{ width: '48%' }}
          />
          <SmallButton label="Unselect all" color={info.dark} outline onPress={() => onChange([], min, max)} style={{ width: '48%' }} />
        </View>
        {op === 'div' ? <Text style={[s.note, { marginTop: 6 }]}>(You can't divide by 0, so 0 is off.)</Text> : null}

        <Text style={s.label}>
          Numbers from <Text style={{ color: info.dark }}>{min}</Text> to <Text style={{ color: info.dark }}>{max}</Text>
        </Text>
        <RangeSlider min={0} max={20} low={min} high={max} color={info.color} dark={info.dark} onChange={(lo, hi) => onChange(numbers, lo, hi)} />
        {usable.length > 0 ? <Text style={s.example}>Like {example}</Text> : null}

        <BigButton label="Next  ›" color={info.color} disabled={usable.length === 0} onPress={onNext} style={{ marginTop: 20 }} />
        {usable.length === 0 ? <Text style={s.note}>Pick at least one number.</Text> : null}
      </ScrollView>
    </Screen>
  );
}

export function ModePick({ settings, best, onPick, onBack }) {
  const modes = getModes(settings);
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll}>
        <BackButton onPress={onBack} />
        <Text style={s.title}>Pick a game</Text>
        {Object.entries(modes)
          .filter(([key]) => settings.modes[key])
          .map(([key, m]) => (
            <BigButton
              key={key}
              label={m.label}
              sub={key === 'speed' && best ? `${m.blurb}\nYour best: ${best}` : m.blurb}
              color={m.color}
              onPress={() => onPick(key)}
            />
          ))}
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  nameBox: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 16 },
  nameInput: { fontSize: 28, borderWidth: 3, borderColor: '#FB8C00', borderRadius: 14, padding: 12, marginBottom: 8, backgroundColor: '#fff' },
  points: { backgroundColor: '#FFE082', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  pointsText: { fontSize: 22, fontWeight: '900', color: '#6D4C00' },
  goalBox: { backgroundColor: '#fff', borderRadius: 16, padding: 12, marginTop: 10 },
  goalText: { fontSize: 17, fontWeight: '800', color: '#E65100' },
  goalBg: { height: 14, borderRadius: 7, backgroundColor: '#FFE0B2', marginTop: 6, overflow: 'hidden' },
  goalFill: { height: 14, borderRadius: 7, backgroundColor: '#FB8C00' },
  bottomRow: { flexDirection: 'row' },
  parent: { alignSelf: 'center', marginTop: 18, padding: 8 },
  parentText: { fontSize: 16, color: '#888', fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  numToggle: { width: '18%', aspectRatio: 1, borderRadius: 16, borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  numToggleText: { fontSize: 30, fontWeight: '800' },
});
