import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { OPS } from '../problems';
import { getStats, lastDays, opSummary, trickyList, formatMinutes, dayKey, streakDays } from '../stats';
import { BigButton, BackButton, Card, Screen, s } from '../ui';
import BarChart from './BarChart';

export default function Stats({ onBack, onTricky }) {
  const data = getStats();
  const days = lastDays(7);
  const today = data.days[dayKey()] || { asked: 0, right: 0, seconds: 0 };
  const ops = opSummary();
  const tricky = trickyList(10);
  const allAsked = Object.values(ops).reduce((a, o) => a + o.asked, 0);

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.scroll}>
        <BackButton onPress={onBack} />
        <Text style={s.title}>📊 My Stats</Text>

        <View style={st.tiles}>
          <Tile big={String(data.points)} small="points" />
          <Tile big={`🔥 ${streakDays()}`} small="day streak" />
          <Tile big={formatMinutes(today.seconds)} small="today" />
        </View>

        <Card>
          <Text style={s.h2}>Right answers this week</Text>
          <BarChart
            data={days}
            valueKey="right"
            detail={(d) => `${d.label}: ${d.right} right out of ${d.asked}, ${formatMinutes(d.seconds)} of practice`}
          />
        </Card>

        <Card>
          <Text style={s.h2}>How I'm doing</Text>
          {allAsked === 0 ? <Text style={s.body}>Play a game to see your stats here.</Text> : null}
          {Object.entries(ops)
            .filter(([, o]) => o.asked > 0)
            .map(([key, o]) => {
              const pct = Math.round((o.right / o.asked) * 100);
              return (
                <View key={key} style={{ marginVertical: 6 }}>
                  <View style={s.row}>
                    <Text style={s.body}>
                      {OPS[key].symbol} {OPS[key].label}
                    </Text>
                    <Text style={[s.body, { fontWeight: '800' }]}>{pct}% right</Text>
                  </View>
                  <View style={st.meterBg}>
                    <View style={[st.meter, { width: `${pct}%`, backgroundColor: OPS[key].color }]} />
                  </View>
                </View>
              );
            })}
        </Card>

        <Card>
          <Text style={s.h2}>🏆 My Tricky 10</Text>
          {tricky.length === 0 ? (
            <Text style={s.body}>Nothing tricky yet. Keep playing and this list will fill up with the ones that trip you up.</Text>
          ) : (
            <>
              {tricky.map((f, i) => (
                <View key={f.key} style={[s.row, { paddingVertical: 4 }]}>
                  <Text style={st.tricky}>
                    {i + 1}. {f.p.text} = {f.p.answer}
                  </Text>
                  <Text style={s.note}>
                    {f.right}✅ {f.wrong}❌
                  </Text>
                </View>
              ))}
              <BigButton label="Practice my Tricky 10" color="#C62828" onPress={onTricky} />
            </>
          )}
          <Text style={[s.note, { marginTop: 6 }]}>Get one right 3 times in a row, fast, and it comes off the list!</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Tile({ big, small }) {
  return (
    <View style={st.tile}>
      <Text style={st.tileBig} adjustsFontSizeToFit numberOfLines={1}>
        {big}
      </Text>
      <Text style={st.tileSmall}>{small}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  tiles: { flexDirection: 'row', justifyContent: 'space-between' },
  tile: { width: '31.5%', backgroundColor: '#fff', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center' },
  tileBig: { fontSize: 26, fontWeight: '900', color: '#333' },
  tileSmall: { fontSize: 14, color: '#666' },
  meterBg: { height: 14, borderRadius: 7, backgroundColor: '#eee', marginTop: 4, overflow: 'hidden' },
  meter: { height: 14, borderRadius: 7 },
  tricky: { fontSize: 20, fontWeight: '700', color: '#B71C1C' },
});
