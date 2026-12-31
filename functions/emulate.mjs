import assert from 'node:assert/strict';
process.env.GCLOUD_PROJECT = 'demo-battle';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
const { handle } = await import('./index.mjs');
const { key } = await import('./space.mjs');
const owner = {
  uid: 'owner',
  email_verified: true,
  battleAdmin: true,
  firebase: { sign_in_provider: 'google.com' },
};
const player = (i) => ({ uid: code + '-guest' + i, firebase: { sign_in_provider: 'anonymous' } });
const room = { op: 'create', start: Date.now() - 100, end: Date.now() + 3600000, name: 'Demo' };
const { code } = await handle(owner, room);
const other = await handle(owner, room);
assert.notEqual(code, other.code);
const request = { op: 'join', code, id: '001', nick: '測試' };
await assert.rejects(handle(player(1), { op: 'results', code }));
await assert.rejects(handle(player(1), room));
const race = await Promise.allSettled(
  [501, 502].map((i) => handle(player(i), { ...request, code: other.code })),
);
assert.equal(race.filter((x) => x.status === 'fulfilled').length, 1);
await assert.rejects(handle(player(0), { op: 'board', code: other.code }));
await handle(owner, { op: 'close', code: other.code });
await assert.rejects(handle(player(0), { ...request, code: other.code, id: '002' }));
await Promise.all(
  Array.from({ length: 500 }, async (_, i) => {
    const user = player(i);
    await handle(user, { ...request, id: String(i).padStart(3, '0') });
    for (const [index, choice] of key.entries())
      await handle(user, { op: 'answer', code, index, choice });
  }),
);
const rows = await handle(owner, { op: 'export', code });
assert.equal(rows.length, 500);
assert(rows.every((r) => r.score === 100));
const board = await handle(player(1), { op: 'board', code });
assert.equal(board.length, 500);
assert(board.every((row) => !('id' in row)));
console.log('500 runs, 5000 answers, isolated board, ID race, close and authorization passed');

const { getFirestore } = await import('firebase-admin/firestore');
const ref = getFirestore().collection('battleSpaces').doc(code);
await ref.update({ end: Date.now() - 7 * 86400000 });
await assert.rejects(handle(player(0), { op: 'board', code }));
await assert.rejects(handle(player(1), request));
console.log('closed entry and seven-day board cutoff passed');

const { incidentBank, incidentKey } = await import('./banks.mjs');
const fresh = await handle(owner, { ...room, bank: incidentBank });
const who = player(800);
const join = { ...request, code: fresh.code };
await assert.rejects(handle(who, join));
const started = await handle(who, { ...join, supportedBank: incidentBank });
assert.equal(started.bank, incidentBank);
await assert.rejects(
  handle(who, { op: 'answer', code: fresh.code, index: 0, choice: 1, bank: 'classic' }),
);
let result;
for (const [index, choice] of incidentKey.entries()) {
  result = await handle(who, { op: 'answer', code: fresh.code, index, choice, bank: incidentBank });
}
assert.equal(result.score, 100);
assert.equal(
  (await handle(who, { op: 'resume', code: fresh.code, supportedBank: incidentBank })).bank,
  incidentBank,
);
console.log('incident bank admission, version mismatch, score and resume passed');
