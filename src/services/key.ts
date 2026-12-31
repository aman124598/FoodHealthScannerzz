import * as SecureStore from 'expo-secure-store';
import { getSetting, saveSetting } from './database';

const keyName = 'gemini_api_key';

// Prevent a slow migration from restoring an old key after replacement or removal.
let queue: Promise<void> = Promise.resolve();
function serialize<T>(action: () => Promise<T>): Promise<T> {
  const operation = queue.then(action);
  queue = operation.then(
    () => {},
    () => {},
  );
  return operation;
}

export function isRemembered() {
  return true;
}

async function update(value: string) {
  if (value) await SecureStore.setItemAsync(keyName, value);
  await saveSetting(keyName, '');
  if (!value) await SecureStore.deleteItemAsync(keyName);
}

export function saveKey(value: string, _remember = true) {
  return serialize(() => update(value.trim()));
}

export function readKey() {
  return serialize(async () => {
    const stored = await SecureStore.getItemAsync(keyName);
    const legacy = (await getSetting(keyName))?.trim();
    if (legacy) await update(stored || legacy);
    return stored || legacy || '';
  });
}
