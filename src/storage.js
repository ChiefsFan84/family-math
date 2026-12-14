// Saves data on this device only (phone storage in Expo Go, browser storage on the web).
import AsyncStorage from '@react-native-async-storage/async-storage';

export async function load(key, fallback) {
  try {
    const v = await AsyncStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
}

// ---------- backup ----------
// Turns everything the app saved into one code a parent can keep, and back.
const toB64 = (str) => btoa(unescape(encodeURIComponent(str)));
const fromB64 = (b64) => decodeURIComponent(escape(atob(b64)));

export async function exportBackup() {
  const keys = await AsyncStorage.getAllKeys();
  const pairs = await AsyncStorage.multiGet(keys);
  const data = {};
  for (const [k, v] of pairs) if (v != null) data[k] = v;
  return 'FM1:' + toB64(JSON.stringify({ v: 1, at: Date.now(), data }));
}

// Returns true if the code worked.
export async function importBackup(code) {
  try {
    const clean = String(code).trim().replace(/\s+/g, '');
    if (!clean.startsWith('FM1:')) return false;
    const obj = JSON.parse(fromB64(clean.slice(4)));
    if (!obj || typeof obj.data !== 'object') return false;
    const pairs = Object.entries(obj.data).filter(([, v]) => typeof v === 'string');
    if (!pairs.length) return false;
    await AsyncStorage.multiSet(pairs);
    return true;
  } catch {
    return false;
  }
}
