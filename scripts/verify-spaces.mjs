// Invalid joins exercise the rate limiter. No real employee data or room creation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base = 'https://cyber-hero-level-up.web.app';
for (const [path, file] of [
  ['/', 'index.html'],
  ['/play', 'index.html'],
  ['/admin', 'online/index.html'],
  ['/online/', 'online/index.html'],
  ['/sw.js', 'sw.js'],
  ['/manifest.webmanifest', 'manifest.webmanifest'],
  ['/icon-512.png', 'icon-512.png'],
]) {
  const r = await fetch(base + path, { cache: 'no-store' });
  assert.equal(r.status, 200, path);
  assert(Buffer.from(await r.arrayBuffer()).equals(readFileSync('dist/' + file)), path + ' differs');
  console.log('matched', path);
}
for (const [op, status] of [
  ['list', 401],
  ['export', 401],
  ['join', 400],
]) {
  const r = await fetch(base + '/api/battle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Battle': '1' },
    body: JSON.stringify({ op, code: 'invalid' }),
  });
  assert.equal(r.status, status, op);
  assert((await r.json()).error);
  assert.match(r.headers.get('cache-control'), /no-store/);
  console.log(op, 'rejected', status);
}
