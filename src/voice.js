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

// Listens until stop() is called. Calls onHeard(number, isFinal).
// Returns { stop, consume }. Call consume() after an answer is used, so the
// words already heard are not counted again on the next problem.
// (Safari keeps adding to one long transcript, so we count words instead of
// trusting result numbers.)
export function startListening(onHeard, onState) {
  const Rec = getRecognizer();
  if (!Rec) return { stop: () => {}, consume: () => {} };
  let active = true;
  let words = []; // every word heard in this listening session
  let usedWords = 0; // how many of those words are already used up
  const rec = new Rec();
  rec.lang = 'en-US';
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (e) => {
    let full = '';
    for (let i = 0; i < e.results.length; i++) full += ' ' + e.results[i][0].transcript;
    words = full.trim().split(/\s+/).filter(Boolean);
    const fresh = words.slice(usedWords).join(' ');
    if (!fresh) return;
    const num = parseNumber(fresh);
    const last = e.results[e.results.length - 1];
    if (num !== null) onHeard(num, last.isFinal);
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      active = false;
      onState && onState('blocked');
    }
  };
  rec.onend = () => {
    // Browsers stop listening after a pause, so start again with a clean slate.
    words = [];
    usedWords = 0;
    if (active) {
      try { rec.start(); } catch (_) {}
    } else {
      onState && onState('off');
    }
  };
  try { rec.start(); onState && onState('on'); } catch (_) { onState && onState('blocked'); }
  return {
    stop: () => {
      active = false;
      try { rec.stop(); } catch (_) {}
    },
    consume: () => {
      usedWords = words.length;
    },
  };
}
