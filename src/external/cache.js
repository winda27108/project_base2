const store = new Map();

function get(key) {
  const e = store.get(key);
  if (!e) return null;
  if (Date.now() > e.exp) { store.delete(key); return null; }
  return e.value;
}

function set(key, value, ttlMs) {
  store.set(key, { value, exp: Date.now() + ttlMs });
}

module.exports = { get, set };