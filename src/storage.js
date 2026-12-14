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
