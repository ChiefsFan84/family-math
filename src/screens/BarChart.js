// Simple bar chart: one bar per day. Tap a bar to see its details.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function BarChart({ data, valueKey, color = '#00897B', height = 140, format = (v) => String(v), detail }) {
  const [picked, setPicked] = useState(null);
  const maxV = Math.max(1, ...data.map((d) => d[valueKey]));
  const sel = picked != null ? data[picked] : null;
  return (
    <View>
      <Text style={st.detail}>{sel ? detail(sel) : 'Tap a bar to see that day.'}</Text>
      <View style={[st.plot, { height }]}>
        {data.map((d, i) => {
          const v = d[valueKey];
          const h = v > 0 ? Math.max(4, (v / maxV) * (height - 24)) : 0;
          return (
            <Pressable key={d.key} style={st.col} onPress={() => setPicked(i === picked ? null : i)}>
              <Text style={st.value}>{v > 0 ? format(v) : ''}</Text>
              <View
                style={[
                  st.bar,
                  { height: h, backgroundColor: color, opacity: picked == null || picked === i ? 1 : 0.45 },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={st.axis} />
      <View style={st.labels}>
        {data.map((d) => (
          <Text key={d.key} style={st.label}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  detail: { fontSize: 15, color: '#555', marginBottom: 6, minHeight: 20 },
  plot: { flexDirection: 'row', alignItems: 'flex-end' },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', paddingHorizontal: 1 },
  bar: { width: '70%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  value: { fontSize: 13, color: '#333', fontWeight: '700', marginBottom: 2 },
  axis: { height: 1, backgroundColor: '#bbb' },
  labels: { flexDirection: 'row', marginTop: 4 },
  label: { flex: 1, textAlign: 'center', fontSize: 12, color: '#666' },
});
