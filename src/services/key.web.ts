const keyName = 'foodhealth.gemini_api_key';

function requireSecurePage() {
  if (typeof window === 'undefined' || !window.isSecureContext)
    throw new Error('Open FoodHealth over HTTPS or localhost.');
}

export async function saveKey(value: string, remember = false) {
  if (!value) {
    localStorage.removeItem(keyName);
    sessionStorage.removeItem(keyName);
    return;
  }
  requireSecurePage();
  const target = remember ? localStorage : sessionStorage;
  target.setItem(keyName, value);
  (remember ? sessionStorage : localStorage).removeItem(keyName);
}

export async function readKey() {
  requireSecurePage();
  return sessionStorage.getItem(keyName) || localStorage.getItem(keyName) || '';
}

export function isRemembered() {
  return !!localStorage.getItem(keyName) && !sessionStorage.getItem(keyName);
}
