import AsyncStorage from '@react-native-async-storage/async-storage';

import { initialState, STORAGE_KEY, validatePersistedState, type PersistedState } from './persistedState';

export async function readAppState(): Promise<PersistedState> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  return stored === null ? initialState : validatePersistedState(JSON.parse(stored));
}

export function writeAppState(state: PersistedState): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearAppState(): Promise<void> {
  return AsyncStorage.removeItem(STORAGE_KEY);
}
