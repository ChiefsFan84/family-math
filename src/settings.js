// Parent settings: what Tate can pick, round sizes, rewards, and the PIN.
import { load, save } from './storage';

export const DEFAULT_SETTINGS = {
  ops: { add: true, sub: true, mul: true, div: true },
  modes: { standard: true, speed: true, choice: true, listen: true },
  roundLength: 10,
  dailyGoal: 30,
  speedSeconds: 60,
  rewards: [
    { id: 'r1', name: '15 minutes of screen time', cost: 50 },
    { id: 'r2', name: 'A dessert', cost: 30 },
  ],
  pin: null,
};

const KEY = 'parent-settings-v1';

export async function loadSettings() {
  const saved = await load(KEY, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    ops: { ...DEFAULT_SETTINGS.ops, ...(saved.ops || {}) },
    modes: { ...DEFAULT_SETTINGS.modes, ...(saved.modes || {}) },
  };
}

export function saveSettings(s) {
  save(KEY, s);
}
