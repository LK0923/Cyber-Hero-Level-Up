import test from 'node:test';
import assert from 'node:assert/strict';
import { incidentLevel } from './incidents.js';
import { incidentKey } from '../../functions/banks.mjs';
import { applyOptionOrder } from './order.js';

for (const lang of ['zh-TW', 'en', 'id', 'th'])
  test(lang + ' incident questions and keyed explanations', () => {
    const rows = incidentKey.map((answerIndex, i) => {
      const level = incidentLevel(lang, { id: i + 1, optionIds: ['A', 'B', 'C', 'D'], card: {} });
      assert.equal(level.answerIndex, answerIndex);
      assert.equal(level.options.length, 4);
      assert.equal(new Set(level.options).size, 4);
      assert(level.explanation && level.tip && level.hint && level.question);
      assert.equal(level.optionFeedback.length, 4);
      const shuffled = applyOptionOrder(level, [2, 0, 3, 1]);
      assert.equal(shuffled.options[shuffled.answerIndex], level.options[answerIndex]);
      return level.question;
    });
    assert.equal(new Set(rows).size, 10);
  });
