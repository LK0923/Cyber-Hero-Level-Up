// Short, bounded per-instance cache. Only public projected rows enter this map.
export function boardCache(ttl = 15000) {
  const rooms = new Map();
  return (code, load, now = Date.now()) => {
    const prior = rooms.get(code);
    if (prior && prior.expires > now) return prior.promise;
    if (rooms.size >= 64) rooms.delete(rooms.keys().next().value);
    const promise = Promise.resolve()
      .then(load)
      .catch((error) => {
        if (rooms.get(code)?.promise === promise) rooms.delete(code);
        throw error;
      });
    rooms.set(code, { promise, expires: now + ttl });
    return promise;
  };
}

// Before database access. Higher shared-IP ceiling for company networks.
export function limiter() {
  const counts = new Map();
  let windowId;
  return (id, limit, now = Date.now()) => {
    const minute = Math.floor(now / 60000);
    if (minute !== windowId) {
      counts.clear();
      windowId = minute;
    }
    if (counts.size >= 20000 && !counts.has(id)) return false;
    const n = (counts.get(id) || 0) + 1;
    counts.set(id, n);
    return n <= limit;
  };
}
