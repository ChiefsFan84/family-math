import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { OPS } from '../problems';
import { BigButton, Screen, s } from '../ui';

export default function Results({ op, result, best, newBest, earned, streak, onAgain, onRetryMissed, onHome }) {
  const { asked, right, missed, mode } = result;
  const pct = asked ? right / asked : 0;
  const stars = mode === 'speed' ? Math.min(3, Math.floor(right / 8)) : pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct > 0 ? 1 : 0;
  const cheer =
    mode === 'speed'
      ? newBest ? 'NEW RECORD! 🏆' : `You got ${right}!`
      : pct === 1 ? 'PERFECT! 🏆'
      : pct >= 0.7 ? 'Great work!'
      : 'Good practice! Every try makes your brain stronger.';

  return (
    <Screen>
      <ScrollView contentContainerStyle={[s.scroll, { alignItems: 'center' }]}>
        <Text style={st.stars}>{'⭐'.repeat(stars) + '☆'.repeat(3 - stars)}</Text>
        <Text style={s.title}>{cheer}</Text>
        <Text style={st.bigScore}>
          {right} {mode === 'speed' ? 'right' : `out of ${asked}`}
        </Text>
        {earned > 0 ? <Text style={st.earned}>+{earned} points! ⭐</Text> : null}
        {result.goalBonus ? <Text style={st.goal}>🎯 You hit today's goal! 🔥 {streak}-day streak</Text> : null}
        {mode === 'speed' && best && OPS[op] ? <Text style={s.note}>Best {OPS[op].label.toLowerCase()} score: {best}</Text> : null}

        {missed.length > 0 ? (
          <View style={st.missedBox}>
            <Text style={s.label}>Let's remember these:</Text>
            {missed.map((m) => (
              <Text key={m.text} style={st.missed}>
                {m.text} = {m.answer}
              </Text>
            ))}
          </View>
        ) : null}

        {missed.length > 0 ? (
          <BigButton label="Practice the ones I missed" color="#FB8C00" onPress={onRetryMissed} style={{ width: '100%' }} />
        ) : null}
        <BigButton label="Play again" color="#00897B" onPress={onAgain} style={{ width: '100%' }} />
        <BigButton label="Home" color="#607D8B" onPress={onHome} style={{ width: '100%' }} />
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  stars: { fontSize: 50, marginBottom: 6 },
  bigScore: { fontSize: 40, fontWeight: '900', color: '#333', marginBottom: 6 },
  goal: { fontSize: 20, fontWeight: '800', color: '#E65100', marginBottom: 10, textAlign: 'center' },
  earned: { fontSize: 24, fontWeight: '900', color: '#B8860B', marginBottom: 10 },
  missedBox: { width: '100%', backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 12 },
  missed: { fontSize: 26, fontWeight: '700', color: '#C62828', textAlign: 'center', marginVertical: 2 },
});
