// Builds math problems for Tate.
// "numbers" = the facts he is working on (like the 8s).
// "min" and "max" = the range for the other number (sliders, 0 to 20).

export const OPS = {
  add: { label: 'Adding', symbol: '+', color: '#43A047', dark: '#2E7D32' },
  sub: { label: 'Subtracting', symbol: '−', color: '#1E88E5', dark: '#1565C0' },
  mul: { label: 'Multiplying', symbol: '×', color: '#FB8C00', dark: '#E65100' },
  div: { label: 'Dividing', symbol: '÷', color: '#8E24AA', dark: '#6A1B9A' },
};

export const DEFAULT_NUMBERS = {
  add: [1, 2, 3],
  sub: [1, 2, 3],
  mul: [8],
  div: [2],
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function usableNumbers(op, numbers) {
  // You can't divide by 0, so drop it for division.
  return op === 'div' ? numbers.filter((n) => n !== 0) : numbers;
}

// A shuffled "deck" of every fact in the range, so each one comes up
// before any repeats (better for memory than pure random).
let deck = [];
let deckKey = '';
function drawFact(op, numbers, min, max) {
  const key = `${op}|${numbers.join(',')}|${min}|${max}`;
  if (key !== deckKey || deck.length === 0) {
    deckKey = key;
    const all = [];
    for (const n of usableNumbers(op, numbers)) for (let k = Math.min(min, max); k <= max; k++) all.push([n, k]);
    deck = shuffle(all);
  }
  return deck.pop();
}

function buildOne(op, numbers, min, max) {
  const [n, k] = drawFact(op, numbers, min, max);
  const flip = Math.random() < 0.5;
  switch (op) {
    case 'add':
      return flip ? { text: `${k} + ${n}`, answer: n + k, n } : { text: `${n} + ${k}`, answer: n + k, n };
    case 'sub':
      // Never goes below zero: (n + k) - n = k
      return { text: `${n + k} − ${n}`, answer: k, n };
    case 'mul':
      return flip ? { text: `${k} × ${n}`, answer: n * k, n } : { text: `${n} × ${k}`, answer: n * k, n };
    case 'div':
    default:
      return { text: `${n * k} ÷ ${n}`, answer: k, n };
  }
}

export function makeProblem(op, numbers, min, max, prevText) {
  let p = buildOne(op, numbers, min, max);
  // Try not to ask the exact same thing twice in a row.
  for (let i = 0; i < 6 && p.text === prevText; i++) p = buildOne(op, numbers, min, max);
  return p;
}

export function makeChoices(problem) {
  const { answer, n } = problem;
  const near = [answer + 1, answer - 1, answer + 2, answer - 2, answer + n, answer - n, answer + 10, answer - 10];
  const set = new Set();
  for (const c of shuffle(near)) {
    if (c >= 0 && c !== answer) set.add(c);
    if (set.size === 3) break;
  }
  let bump = 3;
  while (set.size < 3) {
    if (answer + bump !== answer) set.add(answer + bump);
    bump++;
  }
  return shuffle([answer, ...set]);
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const GOOD = ['Great job!', 'You got it!', 'Awesome!', 'Nailed it!', 'Super!', 'Way to go!', 'Math star!', 'Boom!'];
const TRY = ['Nice try!', 'Almost!', 'Good effort!', 'Keep going!'];
export const goodMsg = () => pick(GOOD);
export const tryMsg = () => pick(TRY);
