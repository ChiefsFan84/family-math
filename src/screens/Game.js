import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { OPS, makeProblem, makeChoices, goodMsg, tryMsg, spokenText } from '../problems';
import { voiceSupported, startListening, createListener } from '../voice';
import { recordAnswer } from '../stats';
import { BigButton, BackButton, Screen, s } from '../ui';

const MIX = { label: 'Tricky', symbol: '🏆', color: '#C62828', dark: '#B71C1C' };

function NumberPad({ onKey, color }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
  return (
    <View style={st.pad}>
      {keys.map((k) => (
        <Pressable
          key={k}
          onPress={() => onKey(k)}
          style={({ pressed }) => [
            st.padKey,
            { backgroundColor: k === 'C' || k === '⌫' ? '#eee' : '#fff', borderColor: color },
            pressed && { backgroundColor: color },
          ]}
        >
          <Text style={st.padKeyText}>{k}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Game({ op, numbers, min, max, mode, retry, settings, onDone, onQuit }) {
  const info = OPS[op] || MIX;
  const listen = mode === 'listen';
  const canTalk = voiceSupported();
  const speedSeconds = settings.speedSeconds;
  const total = mode === 'speed' ? Infinity : retry ? retry.length : settings.roundLength;
  const firstProblem = () => (retry ? retry[0] : makeProblem(op, numbers, min, max));

  const [problem, setProblem] = useState(firstProblem);
  const [choices, setChoices] = useState(() => (mode === 'choice' ? makeChoices(problem) : []));
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState(null); // {ok, text, picked}
  const [score, setScore] = useState({ asked: 0, right: 0 });
  const [timeLeft, setTimeLeft] = useState(speedSeconds);
  const [streak, setStreak] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceState, setVoiceState] = useState('off');
  const [started, setStarted] = useState(!listen);
  const [speaking, setSpeaking] = useState(false);

  const problemRef = useRef(problem);
  const lockRef = useRef(false);
  const statsRef = useRef({ asked: 0, right: 0, missed: [], goalBonus: 0 });
  const doneRef = useRef(false);
  const timersRef = useRef([]);
  const voiceRef = useRef(null);
  const shownAtRef = useRef(Date.now());
  const speakingRef = useRef(0);
  const listenerRef = useRef(null);
  const heardRef = useRef(false);
  const [needTap, setNeedTap] = useState(false);

  useEffect(
    () => () => {
      timersRef.current.forEach(clearTimeout);
      if (listen) Speech.stop();
      listenerRef.current?.pause();
    },
    []
  );

  // ----- reading out loud (Listen mode) -----
  const say = (text, after) => {
    // The mic keeps running while the app talks. Anything it hears then is ignored.
    speakingRef.current += 1;
    setSpeaking(true);
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      speakingRef.current = Math.max(0, speakingRef.current - 1);
      if (speakingRef.current === 0) {
        setSpeaking(false);
        // Throw away anything the mic heard while the app was talking.
        voiceRef.current?.consume();
      }
      after && after();
    };
    Speech.speak(text, { language: 'en-US', rate: 0.9, onDone: end, onStopped: end, onError: end });
    // Safety net in case the phone never says it finished.
    timersRef.current.push(setTimeout(end, 1500 + text.length * 120));
  };

  const sayProblem = (p) => {
    setNeedTap(false);
    say(spokenText(p), () => {
      shownAtRef.current = Date.now();
      heardRef.current = false;
      const l = listenerRef.current;
      if (!l || lockRef.current || speakingRef.current > 0) return;
      if (!l.running()) l.resume(); // works on most browsers; iPhone may need the tap button
      // If the mic hears nothing for a while, offer the tap button.
      const asked = problemRef.current;
      timersRef.current.push(
        setTimeout(() => {
          if (problemRef.current === asked && !heardRef.current && !lockRef.current) setNeedTap(true);
        }, 5000)
      );
    });
  };

  const startListenMode = () => {
    setStarted(true);
    if (canTalk && !listenerRef.current) {
      const l = createListener(onVoice, setVoiceState, () => {
        if (speakingRef.current === 0) heardRef.current = true;
      });
      listenerRef.current = l;
      voiceRef.current = l;
      l.resume(); // start the mic right from the tap, which iPhone requires
    }
    shownAtRef.current = Date.now();
    sayProblem(problemRef.current); // called right from the tap so phones allow the sound
  };

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const st2 = statsRef.current;
    onDone({ asked: st2.asked, right: st2.right, missed: st2.missed, mode, goalBonus: st2.goalBonus });
  };

  // Speed mode clock
  useEffect(() => {
    if (mode !== 'speed') return;
    const start = Date.now();
    const id = setInterval(() => {
      const left = Math.max(0, speedSeconds - Math.floor((Date.now() - start) / 1000));
      setTimeLeft(left);
      if (left === 0) {
        clearInterval(id);
        finish();
      }
    }, 200);
    return () => clearInterval(id);
  }, []);

  const goNext = () => {
    const st2 = statsRef.current;
    if (st2.asked >= total) return finish();
    const next = retry ? retry[st2.asked] : makeProblem(op, numbers, min, max, problemRef.current.text);
    problemRef.current = next;
    setProblem(next);
    if (mode === 'choice') setChoices(makeChoices(next));
    setInput('');
    setFeedback(null);
    voiceRef.current?.consume();
    shownAtRef.current = Date.now();
    lockRef.current = false;
    if (listen) sayProblem(next);
  };

  const submit = (value) => {
    if (lockRef.current || doneRef.current) return;
    lockRef.current = true;
    voiceRef.current?.consume();
    const p = problemRef.current;
    const ok = value === p.answer;
    const goalBonus = recordAnswer(p, ok, Date.now() - shownAtRef.current);
    const st2 = statsRef.current;
    if (goalBonus) st2.goalBonus = goalBonus;
    st2.asked += 1;
    if (ok) {
      st2.right += 1;
      setStreak((x) => x + 1);
    } else {
      if (!st2.missed.find((m) => m.text === p.text)) st2.missed.push(p);
      setStreak(0);
    }
    setScore({ asked: st2.asked, right: st2.right });
    setFeedback({
      ok,
      text: goalBonus ? `🎯 Daily goal done! +${goalBonus}` : ok ? goodMsg() : `${tryMsg()}  ${p.text} = ${p.answer}`,
      picked: value,
    });

    if (listen) {
      // Say the result, then move on once it is done talking.
      const line = ok ? 'Yes!' : `${spokenText(p)} is ${p.answer}`;
      say(line, () => timersRef.current.push(setTimeout(goNext, ok ? 300 : 600)));
      return;
    }
    const wait = mode === 'speed' ? (ok ? 350 : 1300) : ok ? 900 : 2200;
    timersRef.current.push(setTimeout(goNext, wait));
  };

  const onKey = (k) => {
    if (lockRef.current || !started) return;
    if (k === 'C') return setInput('');
    if (k === '⌫') return setInput((x) => x.slice(0, -1));
    const nextInput = (input + k).slice(0, 3);
    setInput(nextInput);
    // Auto check: once he types as many digits as the answer has, check it. No Enter key needed.
    if (nextInput.length >= String(problemRef.current.answer).length) submit(parseInt(nextInput, 10));
  };

  // Voice answers (web only)
  function onVoice(num, isFinal) {
    if (lockRef.current || speakingRef.current > 0) return;
    setInput(String(num));
    if (num === problemRef.current.answer || isFinal) submit(num);
  }

  useEffect(() => {
    if (!voiceOn) return;
    const voice = startListening(onVoice, setVoiceState);
    voiceRef.current = voice;
    return () => {
      voice.stop();
      voiceRef.current = null;
    };
  }, [voiceOn]);

  const micBlocked = voiceState === 'blocked';
  const showPad = mode !== 'choice' && (!listen || !canTalk || micBlocked);
  const progress =
    mode === 'speed' ? `⏱ ${timeLeft}s   ✅ ${score.right}` : `${Math.min(score.asked + 1, total)} of ${total}   ✅ ${score.right}`;
  const bg = feedback ? (feedback.ok ? '#E8F5E9' : '#FFEBEE') : '#FFF8E7';

  if (!started) {
    return (
      <Screen>
        <BackButton onPress={onQuit} label="✕ Stop" />
        <View style={st.center}>
          <Text style={st.bigEmoji}>🎧</Text>
          <Text style={s.title}>Listen mode</Text>
          <Text style={[s.body, { textAlign: 'center', marginBottom: 20 }]}>
            {canTalk
              ? "I'll say each problem out loud. Just say the answer back to me!"
              : "I'll say each problem out loud. Type the answer."}
          </Text>
          <BigButton label="▶  Start" color="#6D4C41" onPress={startListenMode} style={{ alignSelf: 'stretch' }} />
          <Text style={s.note}>Turn the sound up!</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen bg={bg}>
      <View style={s.row}>
        <BackButton onPress={onQuit} label="✕ Stop" />
        <Text style={st.progress}>{progress}</Text>
      </View>
      <Text style={st.streak}>{streak >= 3 ? `🔥 ${streak} in a row!` : ' '}</Text>

      {listen ? (
        <View style={st.problemBox}>
          {feedback && !feedback.ok ? (
            <Text style={[st.problem, { color: info.dark }]} adjustsFontSizeToFit numberOfLines={1}>
              {problem.text} = {problem.answer}
            </Text>
          ) : (
            <Text style={[st.problem, { color: info.dark }]} adjustsFontSizeToFit numberOfLines={1}>
              {speaking && !feedback ? '🔊' : '🎧'} = {input || '?'}
            </Text>
          )}
        </View>
      ) : (
        <View style={st.problemBox}>
          <Text style={[st.problem, { color: info.dark }]} adjustsFontSizeToFit numberOfLines={1}>
            {problem.text} = {mode === 'choice' ? '?' : input || '?'}
          </Text>
        </View>
      )}

      <View style={st.feedbackBox}>
        {feedback ? (
          <Text style={[st.feedback, { color: feedback.ok ? '#2E7D32' : '#C62828' }]}>
            {feedback.ok ? '⭐ ' : ''}
            {feedback.text}
          </Text>
        ) : null}
      </View>

      {listen ? (
        <BigButton label="🔊 Say it again" color="#6D4C41" onPress={() => !lockRef.current && sayProblem(problemRef.current)} />
      ) : null}
      {listen && canTalk && !micBlocked ? (
        speaking || feedback ? (
          <View style={[st.mic, { backgroundColor: '#999' }]}>
            <Text style={st.micText}>👂 Listen...</Text>
          </View>
        ) : voiceState === 'on' && !needTap ? (
          <View style={[st.mic, { backgroundColor: '#E53935' }]}>
            <Text style={st.micText}>🎤 Listening... say the answer</Text>
          </View>
        ) : (
          <Pressable
            onPress={() => {
              setNeedTap(false);
              heardRef.current = false;
              listenerRef.current?.restart();
            }}
            style={[st.mic, { backgroundColor: '#2E7D32', paddingVertical: 26 }]}
          >
            <Text style={[st.micText, { fontSize: 22 }]}>🎤 Tap here, then say the answer</Text>
          </Pressable>
        )
      ) : null}

      {mode === 'choice' ? (
        <View style={st.choiceGrid}>
          {choices.map((c) => {
            let color = '#3949AB';
            if (feedback) {
              if (c === problem.answer) color = '#43A047';
              else if (c === feedback.picked) color = '#E53935';
              else color = '#9FA8DA';
            }
            return (
              <BigButton key={c} label={String(c)} color={color} onPress={() => submit(c)} style={st.choiceBtn} textStyle={{ fontSize: 40 }} />
            );
          })}
        </View>
      ) : null}
      {showPad ? <NumberPad onKey={onKey} color={info.color} /> : null}

      {canTalk && !listen && mode !== 'choice' ? (
        <Pressable onPress={() => setVoiceOn((v) => !v)} style={[st.mic, { backgroundColor: voiceOn ? '#E53935' : '#555' }]}>
          <Text style={st.micText}>
            {micBlocked ? '🎤 Mic blocked. Check browser settings.' : voiceOn ? '🎤 Listening... say your answer' : '🎤 Tap to talk'}
          </Text>
        </Pressable>
      ) : null}
      {listen && micBlocked ? <Text style={s.note}>Mic is blocked, so type the answer.</Text> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bigEmoji: { fontSize: 90 },
  progress: { fontSize: 20, fontWeight: '700', color: '#444' },
  streak: { fontSize: 18, fontWeight: '700', color: '#E65100', textAlign: 'center', marginTop: 4 },
  problemBox: { alignItems: 'center', justifyContent: 'center', minHeight: 110, marginTop: 6 },
  problem: { fontSize: 60, fontWeight: '900' },
  feedbackBox: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  feedback: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
  padKey: { width: '31%', height: 74, borderRadius: 18, borderWidth: 3, marginBottom: 10, alignItems: 'center', justifyContent: 'center' },
  padKeyText: { fontSize: 34, fontWeight: '800', color: '#333' },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  choiceBtn: { width: '48%', paddingVertical: 34 },
  mic: { borderRadius: 18, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  micText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
