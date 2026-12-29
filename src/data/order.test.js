import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyOptionOrder} from './order.js';

for (const locale of ['zh-TW','en','th','id']) {
  for (const index of Array.from({length:10},(_,i)=>i)) test(locale + ' stage ' + (index+1) + ' shuffled preserves choice feedback and correct ID', () => {
    const {options} = JSON.parse(readFileSync(new URL('./content.'+locale+'.json',import.meta.url))).stages[index];
    const result = applyOptionOrder({
      options: options.map(o=>o.text), optionIds: options.map(o=>o.id),
      optionFeedback: options.map(o=>o.feedback), answerIndex: options.findIndex(o=>o.isCorrect)
    }, [2,0,3,1]);
    assert.equal(result.optionIds[result.answerIndex], options.find(o=>o.isCorrect).id);
    result.optionIds.forEach((id,i)=>{
      assert.ok(result.optionFeedback[i]);
      assert.equal(result.optionFeedback[i],options.find(o=>o.id===id).feedback);
    });
  });
}
