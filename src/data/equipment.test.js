import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { advanceGear, damageLevelFromWrongCount, equipmentForRun, reviewBaseline, armorPose } from './equipment.js';
import { keepWins } from './practice.js';

const answers = line => [...line].map((mark, i) => ({levelId: i + 1, correct: mark === '+'}));
const gear = line => equipmentForRun(answers(line));

test('damage uses the five documented ranges, including all four locales', () => {
  const expected = [0,1,1,2,2,3,3,4,4,4,4];
  for (const locale of ['zh-TW','en','th','id']) {
    const { damageStates } = JSON.parse(readFileSync(new URL('./content.' + locale + '.json', import.meta.url)));
    expected.forEach((stage, misses) => {
      assert.equal(damageLevelFromWrongCount(misses), stage);
      assert.equal(damageStates.findIndex(s => misses >= s.minWrong && misses <= s.maxWrong), stage);
      assert.equal(gear('-'.repeat(misses)).damage, stage);
    });
  }
});

test('three consecutive correct answers promote once, with repeat milestones at six and nine', () => {
  let state = gear('');
  for (let count=1; count<=10; count++) {
    const next = advanceGear(state, true);
    assert.equal(next.streak, count);
    assert.equal(next.rank, 1 + Math.floor(count / 3));
    assert.equal(next.rank > state.rank, [3,6,9].includes(count));
    state = next;
  }
  assert.equal(gear('++-++-++-+').rank, 1);
  assert.equal(gear('++-+++').rank, 2);
  assert.equal(gear('+++--+++').rank, 3);
  assert.equal(gear('+++--+++').damage, 1);
  assert.equal(gear('+++--+++-').streak, 0);
  assert.equal(gear('+++--+++-').rank, 3);
  assert.equal(gear('+++--+++-').damage, 2);
});

test('damage and armor never overwrite one another at pass/fail or during battle', () => {
  assert.deepEqual(armorPose(gear('++++++----')), { pack: '3-wear', frame: 1 });
  assert.deepEqual(armorPose(gear('+++++++---')), { pack: '3-wear', frame: 1 });
  assert.deepEqual(armorPose(gear('------++++')), { pack: '2-wear', frame: 2 });
  assert.deepEqual(armorPose(gear('-------+++')), { pack: '2-wear', frame: 3 });
  assert.deepEqual(armorPose(gear('+++++++++-')), { pack: '4-wear', frame: 0 });
  assert.deepEqual(armorPose(gear('++++++++++')), { pack: 'idle', frame: 3 });
});

test('practice retries keep earned tiers but cannot combine carried cards into a free streak', () => {
  for (const line of ['++-++-++--', '+++-++---+', '++++++----']) {
    const prior = answers(line);
    const wins = keepWins(prior);
    const baseline = reviewBaseline(prior);
    const fresh = equipmentForRun(wins, baseline);
    assert.equal(fresh.rank, gear(line).rank);
    assert.equal(fresh.streak, 0);
    assert.equal(fresh.wrongCount, 0);
    const attempt = [...wins,...answers('+++-')];
    const again = reviewBaseline(attempt,baseline);
    assert.equal(again.rank, gear(line).rank+1);
    assert.equal(equipmentForRun(keepWins(attempt), again).streak, 0);
    assert.equal(equipmentForRun(keepWins(attempt), again).rank, again.rank);
  }
  assert.deepEqual(gear(''), { rank: 1, streak: 0, wrongCount: 0, damage: 0 });
});

test('all 1024 ten-question paths give correct tiers and frames without mutating history', () => {
  for (let n=0; n<1024; n++) {
    const bits = n.toString(2).padStart(10,'0');
    const line = bits.replaceAll('1','+').replaceAll('0','-');
    const rows = Object.freeze(answers(line));
    const current = equipmentForRun(rows);
    const groups = bits.split('0');
    assert.equal(current.rank, 1 + groups.reduce((t,s)=>t + Math.floor(s.length/3),0));
    assert.equal(current.streak,groups.at(-1).length);
    assert.equal(current.wrongCount,groups.length-1);
    assert.equal(current.damage,Math.min(4,Math.ceil((groups.length-1)/2)));
    const pose = armorPose(current);
    assert.ok(pose.frame >= 0 && pose.frame <= 3);
  }
});
