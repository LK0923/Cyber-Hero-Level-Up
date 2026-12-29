import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gearCopy } from './gearCopy.js';
import { MAX_RANK } from './equipment.js';
import { combatSound } from './combatSounds.js';
import { practiceIds } from './practice.js';

test('all hero tiers, wear, attacks and opponents have four square alpha frames per atlas', () => {
  const folder = new URL('../../assets/generated/forge/', import.meta.url);
  const names = practiceIds.map(id => 'boss' + id);
  for (const hero of ['male', 'female']) {
    names.push(hero + '-idle');
    for (let rank = 1; rank <= MAX_RANK; rank++) {
      for (const kind of ['moves', 'wear']) names.push(hero + '-' + rank + '-' + kind);
    }
  }
  const files = names.map(name => 'forge-' + name + '.webp');
  assert.deepEqual(readdirSync(folder).filter(f=>f.endsWith('.webp')).sort(), files.sort());
  for (const file of files) {
    const data = readFileSync(new URL(file, folder));
    assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X', file);
    assert.ok(data[20] & 0x10, file + ' needs transparency');
    assert.equal(data.readUIntLE(24, 3) + 1, 896, file);
    assert.equal(data.readUIntLE(27, 3) + 1, 896, file);
  }
});

test('localized gear, skills, and counters match the number of playable tiers and stages', () => {
  for (const locale of ['zh-TW', 'en', 'th', 'id']) {
    const m = gearCopy(locale);
    assert.equal(new Set(m.counters).size, practiceIds.length);
    for (const hero of ['male', 'female']) {
      assert.equal(new Set(m[hero]).size, MAX_RANK);
      assert.equal(new Set(m[hero+'Skills']).size, MAX_RANK);
      for (const stage of practiceIds) {
        assert.ok(combatSound(stage, hero, true));
        assert.ok(combatSound(stage, hero, false));
      }
    }
  }
});
