import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { getStats, POINTS } from '../stats';
import { BackButton, Card, Screen, SmallButton, s } from '../ui';

export default function Rewards({ settings, onBack, onCashIn, justGot }) {
  const data = getStats();
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll}>
        <BackButton onPress={onBack} />
        <Text style={s.title}>🎁 Rewards</Text>
        <View style={st.bank}>
          <Text style={st.bankBig}>⭐ {data.points}</Text>
          <Text style={st.bankSmall}>points to spend</Text>
        </View>
        {justGot ? (
          <Card style={{ backgroundColor: '#E8F5E9' }}>
            <Text style={[s.body, { fontWeight: '800', textAlign: 'center' }]}>🎉 You got: {justGot}! Enjoy!</Text>
          </Card>
        ) : null}

        {settings.rewards.length === 0 ? <Text style={s.body}>No rewards set up yet. Ask a grown-up to add some.</Text> : null}
        {settings.rewards.map((r0) => {
          const r = { ...r0, cost: Math.max(1, r0.cost || 0) };
          const pct = Math.min(100, Math.round((data.points / Math.max(1, r.cost)) * 100));
          const ready = data.points >= r.cost;
          return (
            <Card key={r.id}>
              <View style={s.row}>
                <Text style={[s.body, { fontWeight: '800', flex: 1 }]}>{r.name}</Text>
                <Text style={[s.body, { fontWeight: '800' }]}>⭐ {r.cost}</Text>
              </View>
              <View style={st.meterBg}>
                <View style={[st.meter, { width: `${pct}%`, backgroundColor: ready ? '#43A047' : '#FFB300' }]} />
              </View>
              {ready ? (
                <SmallButton label="Get it! (grown-up enters PIN)" color="#43A047" onPress={() => onCashIn(r)} style={{ marginTop: 8 }} />
              ) : (
                <Text style={[s.note, { marginTop: 6 }]}>{r.cost - data.points} more points to go!</Text>
              )}
            </Card>
          );
        })}

        <Card>
          <Text style={s.h2}>How to earn points</Text>
          <Text style={s.body}>⭐ {POINTS.right} for every right answer</Text>
          <Text style={s.body}>⭐ {POINTS.finishRound} for finishing a game</Text>
          <Text style={s.body}>⭐ {POINTS.perfectRound} more for a perfect game</Text>
          <Text style={s.body}>⭐ {POINTS.newRecord} for a new Speed record</Text>
          <Text style={s.body}>🎯 {POINTS.dailyGoal} for hitting today's goal, plus 1 for each day of your 🔥 streak</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  bank: { backgroundColor: '#FFE082', borderRadius: 22, padding: 18, alignItems: 'center', marginBottom: 8 },
  bankBig: { fontSize: 48, fontWeight: '900', color: '#6D4C00' },
  bankSmall: { fontSize: 18, color: '#6D4C00', fontWeight: '700' },
  meterBg: { height: 16, borderRadius: 8, backgroundColor: '#eee', marginTop: 8, overflow: 'hidden' },
  meter: { height: 16, borderRadius: 8 },
});
