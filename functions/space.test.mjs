import test from 'node:test';
import assert from 'node:assert/strict';
import { joinable, answer, rank, key } from './space.mjs';
import { readFileSync } from 'node:fs';
const s = { start: 10, end: 20, key };
test('half-open admission, grace only for existing runs', () => {
  assert.deepEqual(
    [9, 10, 19, 20].map((t) => joinable(s, t)),
    [false, true, true, false],
  );
  assert.equal(joinable({ ...s, closed: true }, 15), false);
  assert.throws(() => answer(s, { choices: [] }, 0, 2, 600020));
});
test('first answers immutable, final score and ties across 500 rows', () => {
  let m = { choices: [], joined: 10 };
  assert.throws(() => answer(s, m, 2, 1, 11));
  key.forEach((v, i) => {
    m = answer(s, m, i, i ? v : 0, 20 + i);
  });
  assert.equal(m.score, 90);
  assert.deepEqual(answer(s, m, 9, 2, 40), m);
  assert.throws(() => answer(s, m, 0, 1, 40));
  const rows = rank(Array.from({ length: 500 }, (_, i) => ({ ...m, score: i < 2 ? 100 : 90 })));
  assert.equal(rows[499].rank, 3);
});
test('all language answer keys agree', () => {
  for (const l of ['zh-TW', 'en', 'id', 'th']) {
    const data = JSON.parse(
      readFileSync(new URL('../src/data/content.' + l + '.json', import.meta.url)),
    );
    assert.deepEqual(
      data.stages.map((s) => s.options.findIndex((x) => x.isCorrect)),
      key,
    );
  }
});

test('export fields keep text IDs, flag CSV formulas and preserve zero scores', async () => {
  const { cells, csvCell } = await import('../src/spaceExport.js');
  const r = cells({ id: '00123', nick: '=1+1', score: 0, finished: 123 });
  assert.equal(r[1], '00123');
  assert.equal(r[4], 0);
  assert.equal(csvCell(r[2]), '"\'=1+1"');
});

test('board coalesces parallel refreshes, isolates rooms and expires', async () => {
  const { boardCache, limiter } = await import('./limits.mjs');
  const board = boardCache(100);
  let calls = 0;
  const fetch = async () => ++calls;
  assert.deepEqual(
    await Promise.all(Array.from({ length: 500 }, () => board('a', fetch, 1))),
    Array(500).fill(1),
  );
  assert.equal(await board('b', fetch, 5), 2);
  assert.equal(await board('a', fetch, 101), 3);
  const allow = limiter();
  for (let i = 0; i < 30; i++) assert(allow('one', 30, 1));
  assert(!allow('one', 30, 2));
  assert(allow('two', 30, 2));
  assert(allow('one', 30, 60001));
});
