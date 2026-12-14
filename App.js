import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Slider from '@react-native-community/slider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  OPS, DEFAULT_NUMBERS, usableNumbers, makeProblem, makeChoices, goodMsg, tryMsg,
} from './src/problems';
import { voiceSupported, startListening } from './src/voice';

const QUESTIONS_PER_ROUND = 10;
const SPEED_SECONDS = 60;

const MODES = {
  standard: { label: 'Standard', blurb: `${QUESTIONS_PER_ROUND} problems. Take your time.`, color: '#00897B' },
  speed: { label: 'Speed', blurb: `How many can you get in ${SPEED_SECONDS} seconds?`, color: '#E53935' },
  choice: { label: 'Multiple Choice', blurb: 'Tap the right answer.', color: '#3949AB' },
};

// ---------- small saved-settings helpers ----------
async function load(key, fallback) {
  try {
    const v = await AsyncStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function save(key, value) {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
}

// ---------- shared UI ----------
function BigButton({ label, sub, color, onPress, disabled, style, textStyle }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.bigBtn,
        { backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        pressed && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      <Text style={[styles.bigBtnText, textStyle]}>{label}</Text>
      {sub ? <Text style={styles.bigBtnSub}>{sub}</Text> : null}
    </Pressable>
  );
}

function BackButton({ onPress, label = '‹ Back' }) {
  return (
    <Pressable onPress={onPress} hitSlop={16} style={styles.back}>
      <Text style={styles.backText}>{label}</Text>
    </Pressable>
  );
}

function Screen({ children, bg = '#FFF8E7' }) {
  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <StatusBar style="dark" />
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

// ---------- screens ----------
function Home({ onPick, name, onName }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const askName = name === '' || editing;
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {askName ? (
          <View style={styles.nameBox}>
            <Text style={styles.label}>What's your name?</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Type your name"
              style={styles.nameInput}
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
          <Pressable onLongPress={() => { setDraft(name); setEditing(true); }} delayLongPress={800}>
            <Text style={styles.hello}>Hi {name}! 👋</Text>
          </Pressable>
        )}
        <Text style={styles.title}>What do you want to practice?</Text>
        {Object.entries(OPS).map(([key, op]) => (
          <BigButton
            key={key}
            label={`${op.symbol}  ${op.label}`}
            color={op.color}
            onPress={() => onPick(key)}
            textStyle={{ fontSize: 30 }}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

function Setup({ op, numbers, min, max, onChange, onNext, onBack }) {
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
      <ScrollView contentContainerStyle={styles.scroll}>
        <BackButton onPress={onBack} />
        <Text style={[styles.title, { color: info.dark }]}>{info.symbol} {info.label}</Text>

        <Text style={styles.label}>Which numbers?</Text>
        <View style={styles.grid}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const on = numbers.includes(n);
            const blocked = op === 'div' && n === 0;
            return (
              <Pressable
                key={n}
                disabled={blocked}
                onPress={() => toggle(n)}
                style={[
                  styles.numToggle,
                  { borderColor: info.color, backgroundColor: on ? info.color : '#fff', opacity: blocked ? 0.25 : 1 },
                ]}
              >
                <Text style={[styles.numToggleText, { color: on ? '#fff' : info.dark }]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable onPress={() => onChange(all ? [] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], min, max)}>
          <Text style={[styles.link, { color: info.dark }]}>{all ? 'Clear all' : 'Pick all'}</Text>
        </Pressable>
        {op === 'div' ? <Text style={styles.note}>(You can't divide by 0, so 0 is off.)</Text> : null}

        <Text style={styles.label}>Lowest number: <Text style={{ color: info.dark }}>{min}</Text></Text>
        <Slider
          style={{ width: '100%', height: 50 }}
          minimumValue={0}
          maximumValue={20}
          step={1}
          value={min}
          onValueChange={(v) => {
            const lo = Math.round(v);
            onChange(numbers, lo, Math.max(lo, max));
          }}
          minimumTrackTintColor={info.color}
          maximumTrackTintColor="#ccc"
          thumbTintColor={info.dark}
        />
        <View style={styles.sliderEnds}>
          <Text style={styles.note}>0</Text>
          <Text style={styles.note}>20</Text>
        </View>

        <Text style={styles.label}>Highest number: <Text style={{ color: info.dark }}>{max}</Text></Text>
        <Slider
          style={{ width: '100%', height: 50 }}
          minimumValue={0}
          maximumValue={20}
          step={1}
          value={max}
          onValueChange={(v) => {
            const hi = Math.round(v);
            onChange(numbers, Math.min(min, hi), hi);
          }}
          minimumTrackTintColor={info.color}
          maximumTrackTintColor="#ccc"
          thumbTintColor={info.dark}
        />
        <View style={styles.sliderEnds}>
          <Text style={styles.note}>0</Text>
          <Text style={styles.note}>20</Text>
        </View>
        {usable.length > 0 ? <Text style={styles.example}>Like {example}</Text> : null}

        <BigButton
          label="Next  ›"
          color={info.color}
          disabled={usable.length === 0}
          onPress={onNext}
          style={{ marginTop: 20 }}
        />
        {usable.length === 0 ? <Text style={styles.note}>Pick at least one number.</Text> : null}
      </ScrollView>
    </Screen>
  );
}

function ModePick({ op, onPick, onBack, best }) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <BackButton onPress={onBack} />
        <Text style={styles.title}>Pick a game</Text>
        {Object.entries(MODES).map(([key, m]) => (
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

function NumberPad({ onKey, color }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
  return (
    <View style={styles.pad}>
      {keys.map((k) => (
        <Pressable
          key={k}
          onPress={() => onKey(k)}
          style={({ pressed }) => [
            styles.padKey,
            { backgroundColor: k === 'C' || k === '⌫' ? '#eee' : '#fff', borderColor: color },
            pressed && { backgroundColor: color },
          ]}
        >
          <Text style={styles.padKeyText}>{k}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Game({ op, numbers, min, max, mode, retry, onDone, onQuit }) {
  const info = OPS[op];
  const total = mode === 'speed' ? Infinity : retry ? retry.length : QUESTIONS_PER_ROUND;
  const firstProblem = () => (retry ? retry[0] : makeProblem(op, numbers, min, max));

  const [problem, setProblem] = useState(firstProblem);
  const [choices, setChoices] = useState(() => (mode === 'choice' ? makeChoices(problem) : []));
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState(null); // {ok, text, picked}
  const [score, setScore] = useState({ asked: 0, right: 0 });
  const [timeLeft, setTimeLeft] = useState(SPEED_SECONDS);
  const [streak, setStreak] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceState, setVoiceState] = useState('off');

  const problemRef = useRef(problem);
  const lockRef = useRef(false);
  const statsRef = useRef({ asked: 0, right: 0, missed: [] });
  const doneRef = useRef(false);
  const timersRef = useRef([]);
  const voiceRef = useRef(null);

  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = statsRef.current;
    onDone({ asked: s.asked, right: s.right, missed: s.missed, mode });
  };

  // Speed mode clock
  useEffect(() => {
    if (mode !== 'speed') return;
    const start = Date.now();
    const id = setInterval(() => {
      const left = Math.max(0, SPEED_SECONDS - Math.floor((Date.now() - start) / 1000));
      setTimeLeft(left);
      if (left === 0) {
        clearInterval(id);
        finish();
      }
    }, 200);
    return () => clearInterval(id);
  }, []);

  const goNext = () => {
    const s = statsRef.current;
    if (s.asked >= total) return finish();
    const next = retry ? retry[s.asked] : makeProblem(op, numbers, min, max, problemRef.current.text);
    problemRef.current = next;
    setProblem(next);
    if (mode === 'choice') setChoices(makeChoices(next));
    setInput('');
    setFeedback(null);
    voiceRef.current?.consume();
    lockRef.current = false;
  };

  const submit = (value) => {
    if (lockRef.current || doneRef.current) return;
    lockRef.current = true;
    voiceRef.current?.consume();
    const p = problemRef.current;
    const ok = value === p.answer;
    const s = statsRef.current;
    s.asked += 1;
    if (ok) {
      s.right += 1;
      setStreak((x) => x + 1);
    } else {
      if (!s.missed.find((m) => m.text === p.text)) s.missed.push(p);
      setStreak(0);
    }
    setScore({ asked: s.asked, right: s.right });
    setFeedback({
      ok,
      text: ok ? goodMsg() : `${tryMsg()}  ${p.text} = ${p.answer}`,
      picked: value,
    });
    const wait = mode === 'speed' ? (ok ? 350 : 1300) : ok ? 900 : 2200;
    timersRef.current.push(setTimeout(goNext, wait));
  };

  const onKey = (k) => {
    if (lockRef.current) return;
    if (k === 'C') return setInput('');
    if (k === '⌫') return setInput((x) => x.slice(0, -1));
    const nextInput = (input + k).slice(0, 3);
    setInput(nextInput);
    // Auto check: once he types as many digits as the answer has, check it. No Enter key needed.
    if (nextInput.length >= String(problemRef.current.answer).length) {
      submit(parseInt(nextInput, 10));
    }
  };

  // Voice (web only)
  useEffect(() => {
    if (!voiceOn) return;
    const voice = startListening((num, isFinal) => {
      if (lockRef.current) return;
      const answer = problemRef.current.answer;
      if (num === answer) {
        setInput(String(num));
        submit(num);
      } else if (isFinal) {
        setInput(String(num));
        submit(num);
      } else {
        setInput(String(num));
      }
    }, setVoiceState);
    voiceRef.current = voice;
    return () => {
      voice.stop();
      voiceRef.current = null;
    };
  }, [voiceOn]);

  const showVoice = voiceSupported();
  const progress =
    mode === 'speed' ? `⏱ ${timeLeft}s   ✅ ${score.right}` : `${Math.min(score.asked + 1, total)} of ${total}   ✅ ${score.right}`;
  const bg = feedback ? (feedback.ok ? '#E8F5E9' : '#FFEBEE') : '#FFF8E7';

  return (
    <Screen bg={bg}>
      <View style={styles.gameTop}>
        <BackButton onPress={onQuit} label="✕ Stop" />
        <Text style={styles.progress}>{progress}</Text>
      </View>
      {streak >= 3 ? <Text style={styles.streak}>🔥 {streak} in a row!</Text> : <Text style={styles.streak}> </Text>}

      <View style={styles.problemBox}>
        <Text style={[styles.problem, { color: info.dark }]} adjustsFontSizeToFit numberOfLines={1}>
          {problem.text} = {mode === 'choice' ? '?' : input || '?'}
        </Text>
      </View>

      <View style={styles.feedbackBox}>
        {feedback ? (
          <Text style={[styles.feedback, { color: feedback.ok ? '#2E7D32' : '#C62828' }]}>
            {feedback.ok ? '⭐ ' : ''}
            {feedback.text}
          </Text>
        ) : null}
      </View>

      {mode === 'choice' ? (
        <View style={styles.choiceGrid}>
          {choices.map((c) => {
            let color = MODES.choice.color;
            if (feedback) {
              if (c === problem.answer) color = '#43A047';
              else if (c === feedback.picked) color = '#E53935';
              else color = '#9FA8DA';
            }
            return (
              <BigButton
                key={c}
                label={String(c)}
                color={color}
                onPress={() => submit(c)}
                style={styles.choiceBtn}
                textStyle={{ fontSize: 40 }}
              />
            );
          })}
        </View>
      ) : (
        <NumberPad onKey={onKey} color={info.color} />
      )}

      {showVoice && mode !== 'choice' ? (
        <Pressable
          onPress={() => setVoiceOn((v) => !v)}
          style={[styles.mic, { backgroundColor: voiceOn ? '#E53935' : '#555' }]}
        >
          <Text style={styles.micText}>
            {voiceState === 'blocked'
              ? '🎤 Mic blocked. Check browser settings.'
              : voiceOn
              ? '🎤 Listening... say your answer'
              : '🎤 Tap to talk'}
          </Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

function Results({ op, result, best, newBest, onAgain, onRetryMissed, onHome }) {
  const { asked, right, missed, mode } = result;
  const pct = asked ? right / asked : 0;
  const stars = mode === 'speed' ? Math.min(3, Math.floor(right / 8)) : pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct > 0 ? 1 : 0;
  const cheer =
    mode === 'speed'
      ? newBest
        ? 'NEW RECORD! 🏆'
        : `You got ${right}!`
      : pct === 1
      ? 'PERFECT! 🏆'
      : pct >= 0.7
      ? 'Great work!'
      : 'Good practice! Every try makes your brain stronger.';

  return (
    <Screen>
      <ScrollView contentContainerStyle={[styles.scroll, { alignItems: 'center' }]}>
        <Text style={styles.stars}>{'⭐'.repeat(stars) + '☆'.repeat(3 - stars)}</Text>
        <Text style={styles.title}>{cheer}</Text>
        <Text style={styles.bigScore}>
          {right} {mode === 'speed' ? 'right' : `out of ${asked}`}
        </Text>
        {mode === 'speed' && best ? <Text style={styles.note}>Best {OPS[op].label.toLowerCase()} score: {best}</Text> : null}

        {missed.length > 0 ? (
          <View style={styles.missedBox}>
            <Text style={styles.label}>Let's remember these:</Text>
            {missed.map((m) => (
              <Text key={m.text} style={styles.missed}>
                {m.text} = {m.answer}
              </Text>
            ))}
          </View>
        ) : null}

        {missed.length > 0 ? (
          <BigButton label="Practice the tricky ones" color="#FB8C00" onPress={onRetryMissed} style={{ width: '100%' }} />
        ) : null}
        <BigButton label="Play again" color="#00897B" onPress={onAgain} style={{ width: '100%' }} />
        <BigButton label="Home" color="#607D8B" onPress={onHome} style={{ width: '100%' }} />
      </ScrollView>
    </Screen>
  );
}

// ---------- app ----------
export default function App() {
  const [screen, setScreen] = useState('home');
  const [op, setOp] = useState('mul');
  const [numbers, setNumbers] = useState(DEFAULT_NUMBERS.mul);
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(10);
  const [mode, setMode] = useState('standard');
  const [retry, setRetry] = useState(null);
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [name, setName] = useState(null);

  useEffect(() => {
    load('kid-name', '').then(setName);
  }, []);
  const changeName = (n) => {
    setName(n);
    save('kid-name', n);
  };

  const pickOp = async (key) => {
    setOp(key);
    const saved = await load(`settings-${key}`, null);
    setNumbers(saved?.numbers ?? DEFAULT_NUMBERS[key]);
    setMin(saved?.min ?? 0);
    setMax(saved?.max ?? 10);
    setBest(await load(`best-${key}`, 0));
    setScreen('setup');
  };

  const changeSettings = (nums, lo, hi) => {
    setNumbers(nums);
    setMin(lo);
    setMax(hi);
    save(`settings-${op}`, { numbers: nums, min: lo, max: hi });
  };

  const startGame = (m, retryList = null) => {
    setMode(m);
    setRetry(retryList);
    setGameKey((k) => k + 1);
    setScreen('play');
  };

  const done = (r) => {
    let isNew = false;
    if (r.mode === 'speed' && r.right > best) {
      isNew = true;
      setBest(r.right);
      save(`best-${op}`, r.right);
    }
    setNewBest(isNew);
    setResult(r);
    setScreen('results');
  };

  if (name === null) return <Screen />;
  if (screen === 'home') return <Home onPick={pickOp} name={name} onName={changeName} />;
  if (screen === 'setup')
    return (
      <Setup
        op={op}
        numbers={numbers}
        min={min}
        max={max}
        onChange={changeSettings}
        onNext={() => setScreen('mode')}
        onBack={() => setScreen('home')}
      />
    );
  if (screen === 'mode') return <ModePick op={op} best={best} onPick={(m) => startGame(m)} onBack={() => setScreen('setup')} />;
  if (screen === 'play')
    return (
      <Game
        key={gameKey}
        op={op}
        numbers={numbers}
        min={min}
        max={max}
        mode={mode}
        retry={retry}
        onDone={done}
        onQuit={() => setScreen('mode')}
      />
    );
  return (
    <Results
      op={op}
      result={result}
      best={best}
      newBest={newBest}
      onAgain={() => startGame(result.mode === 'speed' ? 'speed' : mode)}
      onRetryMissed={() => startGame(mode === 'choice' ? 'choice' : 'standard', result.missed)}
      onHome={() => setScreen('home')}
    />
  );
}

const styles = StyleSheet.create({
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
  nameBox: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 16 },
  nameInput: {
    fontSize: 28,
    borderWidth: 3,
    borderColor: '#FB8C00',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  hello: { fontSize: 40, fontWeight: '800', color: '#333', marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '800', color: '#333', marginBottom: 18, textAlign: 'center' },
  label: { fontSize: 22, fontWeight: '700', color: '#333', marginTop: 18, marginBottom: 10 },
  note: { fontSize: 16, color: '#666', textAlign: 'center' },
  link: { fontSize: 18, fontWeight: '700', textAlign: 'right', marginTop: 4, textDecorationLine: 'underline' },
  example: { fontSize: 18, color: '#444', textAlign: 'center', marginTop: 8, fontStyle: 'italic' },
  bigBtn: {
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 16,
    marginVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  bigBtnText: { color: '#fff', fontSize: 26, fontWeight: '800' },
  bigBtnSub: { color: '#fff', fontSize: 16, marginTop: 4, textAlign: 'center', opacity: 0.95 },
  back: { paddingVertical: 6, alignSelf: 'flex-start' },
  backText: { fontSize: 20, fontWeight: '700', color: '#555' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  numToggle: {
    width: '18%',
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  numToggleText: { fontSize: 30, fontWeight: '800' },
  sliderEnds: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -6 },
  gameTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { fontSize: 20, fontWeight: '700', color: '#444' },
  streak: { fontSize: 18, fontWeight: '700', color: '#E65100', textAlign: 'center', marginTop: 4 },
  problemBox: { alignItems: 'center', justifyContent: 'center', minHeight: 110, marginTop: 6 },
  problem: { fontSize: 60, fontWeight: '900' },
  feedbackBox: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  feedback: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
  padKey: {
    width: '31%',
    height: 74,
    borderRadius: 18,
    borderWidth: 3,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padKeyText: { fontSize: 34, fontWeight: '800', color: '#333' },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  choiceBtn: { width: '48%', paddingVertical: 34 },
  mic: { borderRadius: 18, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  micText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  stars: { fontSize: 50, marginBottom: 6 },
  bigScore: { fontSize: 40, fontWeight: '900', color: '#333', marginBottom: 12 },
  missedBox: { width: '100%', backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 12 },
  missed: { fontSize: 26, fontWeight: '700', color: '#C62828', textAlign: 'center', marginVertical: 2 },
});
