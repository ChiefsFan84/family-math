// Speak-your-answer support.
// This only works in a web browser (Chrome, Edge, or Safari) on an https page.
// Expo Go does not include speech recognition, so on the phone app this is off.
import { Platform } from 'react-native';

function getRecognizer() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function voiceSupported() {
  return !!getRecognizer();
}

const ONES = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
// Sound-alike words. Only used when the child says just that one word.
const SOUNDS_LIKE = { oh: 0, won: 1, to: 2, too: 2, tu: 2, for: 4, fore: 4, ate: 8 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

// Turns "fifty six", "56", or "eight times seven is 56" into 56 (the last number said).
// Returns null if no number was heard.
export function parseNumber(text) {
  const t = String(text).toLowerCase().replace(/-/g, ' ').trim();
  const digits = t.match(/\d+/g);
  if (digits) return parseInt(digits[digits.length - 1], 10);
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length === 1 && words[0] in SOUNDS_LIKE) return SOUNDS_LIKE[words[0]];
  const groups = [];
  let cur = null; // { value, hasOnes, hasTens }
  for (const w of words) {
    if (w in TENS) {
      if (cur && cur.hundred && !cur.hasTens && !cur.hasOnes) {
        cur.value += TENS[w];
        cur.hasTens = true;
      } else {
        cur = { value: TENS[w], hasTens: true, hasOnes: false };
        groups.push(cur);
      }
    } else if (w in ONES) {
      const v = ONES[w];
      if (cur && cur.hasTens && !cur.hasOnes && v < 10) {
        cur.value += v;
        cur.hasOnes = true;
      } else if (cur && cur.hundred && !cur.hasOnes) {
        cur.value += v;
        cur.hasOnes = true;
      } else {
        cur = { value: v, hasTens: false, hasOnes: true };
        groups.push(cur);
      }
    } else if (w === 'hundred' && cur) {
      cur.value *= 100;
      cur.hundred = true;
      cur.hasOnes = false;
      cur.hasTens = false;
    } else if (w === 'and') {
      // "one hundred and five"
    } else {
      cur = null;
    }
  }
  return groups.length ? groups[groups.length - 1].value : null;
}

// A mic that can be paused and resumed. Listen mode pauses it while the app
// is talking, because on iPhone the speaker and the mic can't share well.
// Each resume makes a fresh recognizer, which iPhone Safari handles better.
// onHeard(number, isFinal). onState('on' | 'off' | 'blocked').
export function createListener(onHeard, onState, onActivity) {
  let rec = null;
  let wanted = false;
  let words = [];
  let usedWords = 0;
  let fails = 0;

  const begin = () => {
    const Rec = getRecognizer();
    if (!Rec) return;
    const r = new Rec();
    rec = r;
    words = [];
    usedWords = 0;
    let gotAudio = false;
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    r.onstart = () => {
      if (rec === r) onState && onState('on');
    };
    r.onaudiostart = () => {
      gotAudio = true;
      fails = 0;
    };
    r.onresult = (e) => {
      if (rec !== r) return;
      fails = 0;
      onActivity && onActivity();
      let full = '';
      for (let i = 0; i < e.results.length; i++) full += ' ' + e.results[i][0].transcript;
      words = full.trim().split(/\s+/).filter(Boolean);
      const fresh = words.slice(usedWords).join(' ');
      if (!fresh) return;
      const num = parseNumber(fresh);
      const last = e.results[e.results.length - 1];
      if (num !== null) onHeard(num, last.isFinal);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        wanted = false;
        onState && onState('blocked');
      }
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null;
      if (!gotAudio) fails += 1;
      if (wanted && fails < 3) {
        // Browsers stop listening after a pause, so start again.
        setTimeout(() => {
          if (wanted && !rec) begin();
        }, 250);
      } else {
        wanted = false;
        onState && onState('off');
      }
    };
    try {
      r.start();
    } catch (_) {
      rec = null;
      onState && onState('off');
    }
  };

  return {
    resume: () => {
      wanted = true;
      fails = 0;
      if (!rec) begin();
    },
    pause: () => {
      wanted = false;
      const r = rec;
      rec = null;
      if (r) {
        try {
          r.abort ? r.abort() : r.stop();
        } catch (_) {}
      }
      onState && onState('off');
    },
    // Stop and start fresh right away. Call this from a tap: iPhone needs a tap to restart the mic.
    restart: () => {
      const r = rec;
      rec = null;
      if (r) {
        try {
          r.abort ? r.abort() : r.stop();
        } catch (_) {}
      }
      wanted = true;
      fails = 0;
      begin();
    },
    running: () => !!rec,
    consume: () => {
      usedWords = words.length;
    },
  };
}

// Always-on mic (used by the "Tap to talk" button). Returns { stop, consume }.
export function startListening(onHeard, onState) {
  const l = createListener(onHeard, onState);
  l.resume();
  return { stop: l.pause, consume: l.consume };
}
