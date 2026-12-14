export let amountsHidden = false;
const listeners = new Set();

export function onPrivacyChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setPrivacy(hidden) {
  amountsHidden = hidden;
  for (const listener of listeners) listener();
}
