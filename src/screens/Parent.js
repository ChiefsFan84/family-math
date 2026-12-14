// Parent settings: what can be picked, deeper stats, practice tips, and rewards.
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { exportBackup, importBackup } from '../storage';
import { OPS } from '../problems';
import { getModes } from '../modes';
import {
  getStats, allFacts, recommendations, lastDays, opSummary, formatMinutes, addPoints, resetStats, dayKey,
} from '../stats';
import { BackButton, Card, Chips, Screen, SmallButton, ToggleRow, s } from '../ui';
import BarChart from './BarChart';

export default function Parent({ settings, onSaveSettings, onBack, onPractice, onChangePin, onRestored }) {
  const [backup, setBackup] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [restoreCode, setRestoreCode] = useState('');
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [, force] = useState(0);
  const refresh = () => force((x) => x + 1);
  const [confirmReset, setConfirmReset] = useState(false);
  const data = getStats();
  const modes = getModes(settings);
  const facts = allFacts();
  const recs = recommendations(3);
  const ops = opSummary();
  const days = lastDays(7);
  const weekSeconds = days.reduce((a, d) => a + d.seconds, 0);
  const today = data.days[dayKey()] || { seconds: 0 };

  const update = (patch) => onSaveSettings({ ...settings, ...patch });
  const flip = (group, key) => {
    const next = { ...settings[group], [key]: !settings[group][key] };
    if (!Object.values(next).some(Boolean)) return; // keep at least one on
    update({ [group]: next });
  };
  const setReward = (id, patch) => update({ rewards: settings.rewards.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const addReward = () =>
    update({ rewards: [...settings.rewards, { id: `r${Date.now()}`, name: 'New reward', cost: 25 }] });
  const removeReward = (id) => update({ rewards: settings.rewards.filter((r) => r.id !== id) });

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <BackButton onPress={onBack} label="‹ Done" />
        <Text style={s.title}>🔒 Parent Settings</Text>

        <Card>
          <Text style={s.h2}>Practice time</Text>
          <Text style={s.body}>Today: {formatMinutes(today.seconds)}</Text>
          <Text style={s.body}>This week: {formatMinutes(weekSeconds)}</Text>
          <Text style={s.body}>All time: {formatMinutes(data.seconds)} over {data.rounds} games</Text>
          <Text style={[s.note, { textAlign: 'left', marginTop: 4 }]}>
            Counts time spent answering problems, up to 30 seconds per problem, so idle time doesn't count.
          </Text>
          <View style={{ marginTop: 10 }}>
            <BarChart
              data={days.map((d) => ({ ...d, minutes: Math.round(d.seconds / 6) / 10 }))}
              valueKey="minutes"
              color="#6D4C41"
              detail={(d) => `${d.label}: ${formatMinutes(d.seconds)}, ${d.right} of ${d.asked} right`}
            />
          </View>
        </Card>

        <Card>
          <Text style={s.h2}>Points</Text>
          <Text style={s.body}>Balance: ⭐ {data.points}   (earned all time: {data.earned})</Text>
          <View style={[s.row, { marginTop: 8 }]}>
            <SmallButton label="−5" color="#C62828" onPress={() => { addPoints(-5); refresh(); }} style={{ width: '23%' }} />
            <SmallButton label="−1" color="#C62828" outline onPress={() => { addPoints(-1); refresh(); }} style={{ width: '23%' }} />
            <SmallButton label="+1" color="#2E7D32" outline onPress={() => { addPoints(1); refresh(); }} style={{ width: '23%' }} />
            <SmallButton label="+5" color="#2E7D32" onPress={() => { addPoints(5); refresh(); }} style={{ width: '23%' }} />
          </View>
          {data.redeemed.length > 0 ? (
            <>
              <Text style={[s.body, { fontWeight: '800', marginTop: 12 }]}>Recent rewards</Text>
              {data.redeemed.slice(0, 5).map((r) => (
                <Text key={r.ts} style={s.body}>
                  {new Date(r.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: {r.name} (⭐ {r.cost})
                </Text>
              ))}
            </>
          ) : null}
        </Card>

        <Card>
          <Text style={s.h2}>Rewards he can earn</Text>
          {settings.rewards.map((r) => (
            <View key={r.id} style={st.rewardRow}>
              <TextInput value={r.name} onChangeText={(t) => setReward(r.id, { name: t })} style={[st.input, { flex: 1, minWidth: 0 }]} />
              <Text style={s.body}> ⭐</Text>
              <TextInput
                value={r.cost ? String(r.cost) : ''}
                onChangeText={(t) => setReward(r.id, { cost: parseInt(t.replace(/\D/g, ''), 10) || 0 })}
                keyboardType="number-pad"
                style={[st.input, { width: 56, minWidth: 0, textAlign: 'center' }]}
              />
              <SmallButton label="✕" color="#C62828" outline onPress={() => removeReward(r.id)} style={{ marginLeft: 6, paddingHorizontal: 10 }} />
            </View>
          ))}
          <SmallButton label="+ Add a reward" color="#00897B" onPress={addReward} style={{ marginTop: 6 }} />
        </Card>

        <Card>
          <Text style={s.h2}>Recommended practice</Text>
          {recs.length === 0 ? (
            <Text style={s.body}>Not enough answers yet. After a few games, the weakest number groups show up here.</Text>
          ) : (
            recs.map((r) => (
              <View key={`${r.op}${r.num}`} style={[s.row, { paddingVertical: 6 }]}>
                <Text style={[s.body, { flex: 1 }]}>
                  {OPS[r.op].label} with {r.num}s: {Math.round(r.acc * 100)}% right, {(r.avgMs / 1000).toFixed(1)} sec each
                </Text>
                <SmallButton label="Practice" color={OPS[r.op].dark} onPress={() => onPractice(r.op, r.num)} />
              </View>
            ))
          )}
        </Card>

        <Card>
          <Text style={s.h2}>Accuracy by math type</Text>
          {Object.entries(ops).map(([key, o]) => (
            <Text key={key} style={s.body}>
              {OPS[key].symbol} {OPS[key].label}:{' '}
              {o.asked ? `${Math.round((o.right / o.asked) * 100)}% of ${o.asked}, ${(o.ms / o.asked / 1000).toFixed(1)} sec each` : 'not tried yet'}
            </Text>
          ))}
        </Card>

        <Card>
          <Text style={s.h2}>Hardest facts</Text>
          {facts.length === 0 ? <Text style={s.body}>No answers yet.</Text> : null}
          {facts.slice(0, 20).map((f) => (
            <View key={f.key} style={[s.row, st.factRow]}>
              <Text style={[s.body, { fontWeight: '700' }]}>
                {f.p.text} = {f.p.answer}
                {f.mastered ? '  ✔' : ''}
              </Text>
              <Text style={s.note}>
                {f.right}✅ {f.wrong}❌ {(f.avgMs / 1000).toFixed(1)}s
              </Text>
            </View>
          ))}
          {facts.length ? <Text style={[s.note, { marginTop: 4 }]}>✔ = right 3 times in a row, under 5 seconds</Text> : null}
        </Card>

        <Card>
          <Text style={s.h2}>Math types he can pick</Text>
          {Object.entries(OPS).map(([key, o]) => (
            <ToggleRow key={key} label={`${o.symbol}  ${o.label}`} on={settings.ops[key]} onPress={() => flip('ops', key)} color={o.color} />
          ))}
          <Text style={s.h2}>Games he can pick</Text>
          {Object.entries(modes).map(([key, m]) => (
            <ToggleRow key={key} label={m.label} on={settings.modes[key]} onPress={() => flip('modes', key)} color={m.color} />
          ))}
          <Text style={s.h2}>Daily goal (right answers)</Text>
          <Chips options={[10, 20, 30, 50]} value={settings.dailyGoal} onPick={(v) => update({ dailyGoal: v })} color="#E65100" />
          <Text style={s.h2}>Problems per game</Text>
          <Chips options={[5, 10, 15, 20]} value={settings.roundLength} onPick={(v) => update({ roundLength: v })} />
          <Text style={s.h2}>Speed game timer</Text>
          <Chips options={[30, 60, 90, 120]} value={settings.speedSeconds} onPick={(v) => update({ speedSeconds: v })} format={(v) => `${v} sec`} />
        </Card>

        <Card>
          <Text style={s.h2}>Backup</Text>
          <Text style={s.body}>
            Points and stats live only on this device. Safari can erase saved data if the site isn't opened for about a week, so make a backup now and then.
          </Text>
          <SmallButton
            label="Make a backup code"
            color="#00897B"
            style={{ marginTop: 10 }}
            onPress={async () => {
              const code = await exportBackup();
              setBackup(code);
              let copied = false;
              try {
                if (Platform.OS === 'web' && navigator.clipboard) {
                  await navigator.clipboard.writeText(code);
                  copied = true;
                }
              } catch {}
              setBackupMsg(copied ? 'Copied! Paste it in a note or text it to yourself.' : 'Select the code below and copy it to a note.');
            }}
          />
          {backupMsg ? <Text style={[s.note, { marginTop: 6 }]}>{backupMsg}</Text> : null}
          {backup ? (
            <TextInput value={backup} multiline selectTextOnFocus editable={false} style={[st.input, st.code]} />
          ) : null}
          <Text style={[s.body, { fontWeight: '800', marginTop: 14 }]}>Restore from a backup</Text>
          <TextInput
            value={restoreCode}
            onChangeText={(t) => {
              setRestoreCode(t);
              setConfirmRestore(false);
            }}
            placeholder="Paste a backup code here"
            multiline
            style={[st.input, st.code]}
          />
          <SmallButton
            label={confirmRestore ? 'Tap again to replace everything on this device' : 'Restore'}
            color="#C62828"
            outline={!confirmRestore}
            disabled={!restoreCode.trim()}
            style={{ marginTop: 8 }}
            onPress={async () => {
              if (!confirmRestore) return setConfirmRestore(true);
              const ok = await importBackup(restoreCode);
              setConfirmRestore(false);
              if (ok) {
                setRestoreCode('');
                setBackupMsg('');
                onRestored();
              } else {
                setBackupMsg("That code didn't work. Make sure you pasted the whole thing.");
              }
            }}
          />
        </Card>

        <Card>
          <Text style={s.h2}>PIN and data</Text>
          <SmallButton label="Change PIN" color="#607D8B" onPress={onChangePin} />
          <Text style={[s.note, { marginVertical: 8 }]}>
            Stats and points are saved on this device only. The phone app and the web link keep separate stats.
          </Text>
          <SmallButton
            label={confirmReset ? 'Tap again to erase all stats and points' : 'Reset all stats and points'}
            color="#C62828"
            outline={!confirmReset}
            onPress={() => {
              if (!confirmReset) return setConfirmReset(true);
              resetStats();
              setConfirmReset(false);
              refresh();
            }}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  rewardRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  input: { borderWidth: 2, borderColor: '#ccc', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, fontSize: 17, backgroundColor: '#fff' },
  code: { marginTop: 8, minHeight: 70, fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  factRow: { paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#eee' },
});
