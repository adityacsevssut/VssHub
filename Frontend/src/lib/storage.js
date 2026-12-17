const TEMP_CLEANUP_MARKER = 'fyvora_temp_cleanup_v1';
const FYVORA_STORAGE_KEYS = [
  'fyvora_registered_users',
  'fyvora_current_user',
  'fyvora_custom_freelancers',
  'fyvora_freelancer_requests',
  'fyvora_cart',
];

/** Clear any previously stored browser test data once on initial load. */
export function purgeTemporaryStorageOnce() {
  try {
    if (window.localStorage.getItem(TEMP_CLEANUP_MARKER) === 'done') return;
    FYVORA_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    window.localStorage.setItem(TEMP_CLEANUP_MARKER, 'done');
  } catch {
    // Ignore storage errors
  }
}

/** Safely read JSON data from localStorage on the client. */
export function loadJsonStorage(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch {
    // Ignore malformed storage entries
  }
  return fallback;
}

/** Safely persist JSON data into localStorage without breaking demo flow on quota errors. */
export function saveJsonStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

/** Persist a single registered account record by lowercase email without losing prior accounts. */
export function saveRegisteredUserRecord(prevMap, normalizedEmail, record) {
  const next = { ...prevMap, [normalizedEmail]: record };
  saveJsonStorage('fyvora_registered_users', next);
  return next;
}
