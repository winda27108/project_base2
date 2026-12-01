const store = new Map();

function getCache(key) {
  const e = store.get(key);
  if (!e) return null;
  if (Date.now() > e.exp) { store.delete(key); return null; }
  return e.value;
}

function setCache(key, value, ttlMs) {
  store.set(key, { value, exp: Date.now() + ttlMs });
}

module.exports = { getCache, setCache };