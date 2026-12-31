import { readFileSync, writeFileSync } from 'node:fs';
const d = JSON.parse(readFileSync('firebase.json', 'utf8'));
d.emulators.host = '127.0.0.1';
d.emulators.hosting.port = 5050;
d.emulators.ui.enabled = false;
const c = d.hosting.headers[0].headers[0];
c.value = c.value
  .replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099")
  .replace("frame-src 'self'", "frame-src 'self' http://127.0.0.1:9099");
writeFileSync('firebase.local.json', JSON.stringify(d, null, 2));
