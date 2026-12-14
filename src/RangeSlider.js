// One bar with two handles: drag the left one for the lowest number,
// the right one for the highest. Works in Expo Go and on the web.
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

const THUMB = 40;

export default function RangeSlider({ min = 0, max = 20, low, high, onChange, color = '#FB8C00', dark = '#E65100' }) {
  const [width, setWidth] = useState(0);
  const trackRef = useRef(null);
  const pageXRef = useRef(0);
  const activeRef = useRef(null); // 'low' | 'high' | 'either'
  const valsRef = useRef({ low, high });
  valsRef.current = { low, high };
  const widthRef = useRef(0);
  widthRef.current = width;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const usable = () => Math.max(1, widthRef.current - THUMB);
  const toX = (v) => ((v - min) / (max - min)) * usable();
  const toValue = (pageX) => {
    const x = pageX - pageXRef.current - THUMB / 2;
    const v = Math.round(min + (x / usable()) * (max - min));
    return Math.max(min, Math.min(max, v));
  };

  const moveTo = (pageX, dx) => {
    const v = toValue(pageX);
    const { low: lo, high: hi } = valsRef.current;
    let which = activeRef.current;
    if (!which) return;
    if (which === 'either') {
      if (dx === 0) return;
      which = dx < 0 ? 'low' : 'high';
      activeRef.current = which;
    }
    if (which === 'low') onChangeRef.current(Math.min(v, hi), hi);
    else onChangeRef.current(lo, Math.max(v, lo));
  };

  const measureTrack = () => {
    if (trackRef.current && trackRef.current.measure) {
      trackRef.current.measure((x, y, w, h, pageX) => {
        if (typeof pageX === 'number') pageXRef.current = pageX;
      });
    }
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => {
        const px = e.nativeEvent.pageX;
        const finish = () => {
          const v = toValue(px);
          const { low: lo, high: hi } = valsRef.current;
          if (lo === hi) {
            activeRef.current = v < lo ? 'low' : v > hi ? 'high' : 'either';
          } else {
            activeRef.current = Math.abs(v - lo) <= Math.abs(v - hi) ? 'low' : 'high';
            // Past the right handle always moves the right one, and the reverse.
            if (v > hi) activeRef.current = 'high';
            if (v < lo) activeRef.current = 'low';
          }
          if (activeRef.current !== 'either') moveTo(px, 0);
        };
        // Decide right away with the saved position, then refresh it.
        finish();
        measureTrack();
      },
      onPanResponderMove: (e, g) => moveTo(e.nativeEvent.pageX, g.dx),
      onPanResponderRelease: () => {
        activeRef.current = null;
      },
    })
  ).current;

  const lowX = toX(low);
  const highX = toX(high);

  return (
    <View>
      <View
        ref={trackRef}
        style={styles.area}
        onLayout={(e) => {
          setWidth(e.nativeEvent.layout.width);
          measureTrack();
        }}
        {...pan.panHandlers}
      >
        <View pointerEvents="none" style={[styles.track, { left: THUMB / 2, right: THUMB / 2 }]} />
        {width > 0 ? (
          <>
            <View
              pointerEvents="none"
              style={[styles.fill, { left: THUMB / 2 + lowX, width: Math.max(0, highX - lowX), backgroundColor: color }]}
            />
            <View pointerEvents="none" style={[styles.thumb, { left: lowX, backgroundColor: dark }]}>
              <Text style={styles.thumbText}>{low}</Text>
            </View>
            <View pointerEvents="none" style={[styles.thumb, { left: highX, backgroundColor: dark }]}>
              <Text style={styles.thumbText}>{high}</Text>
            </View>
          </>
        ) : null}
      </View>
      <View style={styles.ends}>
        <Text style={styles.endText}>{min}</Text>
        <Text style={styles.endText}>{max}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { height: 60, justifyContent: 'center', cursor: 'pointer', touchAction: 'none', userSelect: 'none' },
  track: { position: 'absolute', height: 8, borderRadius: 4, backgroundColor: '#ddd', top: 26 },
  fill: { position: 'absolute', height: 8, borderRadius: 4, top: 26 },
  thumb: {
    position: 'absolute',
    top: 10,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  thumbText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  endText: { fontSize: 16, color: '#666' },
});
