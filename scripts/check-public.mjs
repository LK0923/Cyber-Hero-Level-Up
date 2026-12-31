// Check the actual Firebase Hosting directory. Never print matching file contents.
import { readdirSync, readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

import { audioFiles } from '../src/data/combatSounds.js';

const dist = 'dist';
const read = path => readFileSync(join(dist, path));
const worker = read('sw.js').toString();
const files = JSON.parse(worker.match(/const files = JSON.parse\('(.+)'\)/)[1]);
const expected = new Set(['sw.js', ...files.map(f => f === '/' ? 'index.html' : f.slice(1))]);
const actual = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(file => !file.isDirectory())
  .map(file => join(file.parentPath, file.name).slice(dist.length + 1).replaceAll('\\', '/'));
const online = actual.filter(p => p.startsWith('online/'));
assert(online.includes('online/index.html'));
for (const path of online) {
  assert(/^online\/(index\.html|assets\/[\w.-]+\.(js|css|png|webp|jpg|svg))$/.test(path),path);
  if (/\.(js|html|css)$/.test(path)) assert(!/AIza[\w-]{30,}|PRIVATE KEY-----|github_pat_|mvp-local-salt|cyberHero\.pendingRuns|\/Users\//.test(read(path).toString()));
}
assert.deepEqual(new Set(actual.filter(p=>!online.includes(p))), expected, 'Extra or missing files in Hosting directory');
assert.deepEqual(files.filter(p => p.startsWith('/audio/')).sort(), audioFiles.map(name => '/audio/' + name).sort());
assert.equal(files.filter(p => p.startsWith('/assets/forge-')).length, 28);
assert.equal(files.filter(p => p.startsWith('/assets/card_')).length, 20);
const publicText = actual.filter(p=>!online.includes(p)).filter(p => /\.(html|css|js|webmanifest)$/.test(p)).map(p => read(p).toString()).join('\n');
const forbidden = [
  /AIza[\w-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_|gh[pousr]_\w{30,}/,
  /VITE_[A-Z_]+|firestore\.googleapis\.com|firebaseapp\.com|\.iam\.gserviceaccount\.com/,
  /adminUsers|employeeId|employeeNo|cyberHero\.(pendingRuns|playerRuns|leaderboard)|mvp-local-salt/,
  /file:\/\/\/|\/Users\/|\/private\/tmp\//,
];
for (const pattern of forbidden) assert(!pattern.test(publicText), 'Private or event-only data detected');
const template = readFileSync('src/worker.js', 'utf8');
const hash = createHash('sha256').update(template);
let bytes = 0;
for (const path of files) {
  const data = read(path === '/' ? 'index.html' : path);
  hash.update(data);
  bytes += data.length;
}
const id = hash.digest('hex').slice(0,16);
assert.equal(worker, template.replace('__VERSION__', id).replace('__FILES__', JSON.stringify(files)), 'Stale offline assets');
console.log('Public bundle verified', files.length, 'cached files,', bytes, 'bytes, cache', id);
