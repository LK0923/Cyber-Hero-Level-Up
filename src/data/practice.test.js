import test from 'node:test';
import assert from 'node:assert/strict';
import {nextPracticeIndex, keepWins} from './practice.js';

test('practice ends after ten answers including mistakes', () => {
  const answers = [false,true,false,...Array(7).fill(true)].map((correct,i)=>({levelId:i+1,correct}));
  assert.equal(nextPracticeIndex([]),0);
  assert.equal(nextPracticeIndex(answers.slice(0,3)),3);
  assert.equal(nextPracticeIndex(answers.slice(0,9)),9);
  assert.equal(nextPracticeIndex(answers.slice(0,2)),2);
  assert.equal(nextPracticeIndex(answers),-1);
  const review = keepWins(answers);
  assert.equal(review.length,8);
  assert.equal(nextPracticeIndex(review),0);
  assert.equal(nextPracticeIndex([...review,answers[0]]),2);
  assert.equal(nextPracticeIndex([...review,answers[0],answers[2]]),-1);
});
