// Tracks every answer so we can find tricky facts, chart progress, and award points.
// Everything is saved on this device only.
import { load, save } from './storage';
import { factKey, OPS } from './problems';

const KEY = 'stats-v1';
const MAX_MS = 30000; // a question counts for at most 30 seconds of practice time

export const POINTS = { right: 1, finishRound: 3, perfectRound: 5, newRecord: 5, dailyGoal: 5 };

let dailyGoal = 30;
export const setDailyGoal = (g) => {
  dailyGoal = g;
};
export const getDailyGoal = () => dailyGoal;

const empty = () => ({
  facts: {}, // factKey -> { p, right, wrong, ms, recent: [1,0,...] }
  days: {}, // 'YYYY-MM-DD' -> { asked, right, seconds }
  points: 0,
  earned: 0,
  seconds: 0,
  rounds: 0,
  redeemed: [], // { ts, name, cost }
});

let data = empty();

export async function loadStats() {
  data = { ...empty(), ...(await load(KEY, {})) };
  return data;
}

export const getStats = () => data;
const persist = () => save(KEY, data);

export function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Returns the bonus points if this answer hit today's goal, else 0.
export function recordAnswer(p, ok, ms) {
  const key = factKey(p);
  const f = data.facts[key] || { p: { op: p.op, n: p.n, k: p.k, text: p.text, answer: p.answer }, right: 0, wrong: 0, ms: 0, recent: [] };
  const t = Math.min(Math.max(ms, 0), MAX_MS);
  if (ok) f.right += 1;
  else f.wrong += 1;
  f.ms += t;
  f.recent = [...f.recent, ok ? 1 : 0].slice(-5);
  data.facts[key] = f;

  const dk = dayKey();
  const d = data.days[dk] || { asked: 0, right: 0, seconds: 0 };
  d.asked += 1;
  if (ok) d.right += 1;
  d.seconds += t / 1000;
  data.days[dk] = d;
  data.seconds += t / 1000;

  let goalBonus = 0;
  if (ok) {
    data.points += POINTS.right;
    data.earned += POINTS.right;
    if (!d.goalMet && d.right >= dailyGoal) {
      d.goalMet = true;
      // 5 for the goal, plus 1 for each day of the streak (up to 7 more).
      goalBonus = POINTS.dailyGoal + Math.min(7, streakDays() - 1);
      data.points += goalBonus;
      data.earned += goalBonus;
    }
  }
  persist();
  return goalBonus;
}

// Days in a row the daily goal was met. Today counts once it's met;
// if today isn't met yet, the streak from yesterday still stands.
export function streakDays() {
  let count = 0;
  const d = new Date();
  if (!(data.days[dayKey(d)] || {}).goalMet) d.setDate(d.getDate() - 1);
  while ((data.days[dayKey(d)] || {}).goalMet) {
    count += 1;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export function todayProgress() {
  const t = data.days[dayKey()] || { right: 0 };
  return { right: t.right, goal: dailyGoal, met: !!t.goalMet };
}

// Bonus points at the end of a round. Returns the bonus.
export function recordRound({ asked, right, mode, newRecord }) {
  let bonus = 0;
  if (asked >= 5) bonus += POINTS.finishRound;
  if (mode !== 'speed' && asked >= 5 && right === asked) bonus += POINTS.perfectRound;
  if (newRecord) bonus += POINTS.newRecord;
  data.points += bonus;
  data.earned += bonus;
  data.rounds += 1;
  persist();
  return bonus;
}

export function addPoints(n) {
  data.points = Math.max(0, data.points + n);
  if (n > 0) data.earned += n;
  persist();
}

export function redeem(reward) {
  if (data.points < reward.cost) return false;
  data.points -= reward.cost;
  data.redeemed = [{ ts: Date.now(), name: reward.name, cost: reward.cost }, ...data.redeemed].slice(0, 50);
  persist();
  return true;
}

export function resetStats() {
  data = empty();
  persist();
}

// ---------- reading the stats ----------
function factInfo(key, f) {
  const tries = f.right + f.wrong;
  const avgMs = tries ? f.ms / tries : 0;
  const missRate = (f.wrong + 0.5) / (tries + 1);
  const recentMiss = f.recent.length ? f.recent.filter((x) => x === 0).length / f.recent.length : 0;
  const slow = Math.min(1, Math.max(0, (avgMs - 4000) / 8000));
  const score = 0.5 * missRate + 0.3 * recentMiss + 0.2 * slow;
  const lastThreeRight = f.recent.length >= 3 && f.recent.slice(-3).every((x) => x === 1);
  return { key, ...f, tries, avgMs, score, mastered: lastThreeRight && avgMs < 5000 };
}

// The hardest facts: missed a lot or slow, and not mastered yet.
export function trickyList(limit = 10) {
  return Object.entries(data.facts)
    .map(([k, f]) => factInfo(k, f))
    .filter((f) => (f.wrong > 0 || f.avgMs > 6000) && !f.mastered)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function allFacts() {
  return Object.entries(data.facts)
    .map(([k, f]) => factInfo(k, f))
    .sort((a, b) => b.score - a.score);
}

export function lastDays(count = 7) {
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    const v = data.days[k] || { asked: 0, right: 0, seconds: 0 };
    out.push({ key: k, label: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }), ...v });
  }
  return out;
}

export function opSummary() {
  const out = {};
  for (const op of Object.keys(OPS)) out[op] = { asked: 0, right: 0, ms: 0 };
  for (const f of Object.values(data.facts)) {
    const o = out[f.p.op];
    if (!o) continue;
    o.asked += f.right + f.wrong;
    o.right += f.right;
    o.ms += f.ms;
  }
  return out;
}

// Which number families need work, like "the 8s in multiplying".
export function recommendations(limit = 3) {
  const fam = {};
  for (const f of Object.values(data.facts)) {
    const { op, n, k } = f.p;
    const nums = op === 'add' || op === 'mul' ? [...new Set([n, k].filter((x) => x <= 9))] : [n];
    for (const num of nums) {
      const key = `${op}|${num}`;
      const g = fam[key] || { op, num, asked: 0, right: 0, ms: 0 };
      g.asked += f.right + f.wrong;
      g.right += f.right;
      g.ms += f.ms;
      fam[key] = g;
    }
  }
  return Object.values(fam)
    .filter((g) => g.asked >= 4)
    .map((g) => ({ ...g, acc: g.right / g.asked, avgMs: g.ms / g.asked }))
    .filter((g) => g.acc < 0.9 || g.avgMs > 6000)
    .sort((a, b) => a.acc - b.acc || b.avgMs - a.avgMs)
    .slice(0, limit);
}

export function formatMinutes(seconds) {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} hr ${m % 60} min`;
}
