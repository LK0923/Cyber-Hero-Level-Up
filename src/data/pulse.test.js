import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { combatSound } from './combatSounds.js';

for (const [locale, length] of Object.entries({'zh-TW':16, en:29, id:30, th:34})) {
  test(locale + ' fits short mobile prompts and keeps all four answer IDs and explanations', () => {
    const { stages } = JSON.parse(readFileSync(new URL('./content.' + locale + '.json', import.meta.url)));
    assert.equal(stages.length, 10);
    assert.equal(stages.map(s => s.options.find(o => o.isCorrect).id).join(''), 'BCCBBCBBBC');
    for (const stage of stages) {
      assert.equal(stage.options.filter(o => o.isCorrect).length, 1);
      assert.equal(new Set(stage.options.map(o => o.text)).size, 4);
      assert.equal(stage.options.map(o => o.id).join(''), 'ABCD');
      assert.ok(stage.explanation && stage.options.every(o => o.feedback));
      for (const line of [stage.question, ...stage.options.map(o => o.text)]) {
        assert.ok(line && [...line].length <= length && !/[\n…]/u.test(line), stage.id + ' ' + line);
      }
    }
  });
}
test('the two heroes sound distinct at every stage, with ten unique boss cues', () => {
  const stages = Array.from({length: 10}, (_, i) => i + 1);
  for (const stage of stages) assert.notEqual(combatSound(stage,'male',true),combatSound(stage,'female',true));
  assert.equal(new Set(stages.map(i => combatSound(i,'male',false))).size, 10);
});

test('reward status distinguishes a perfect run from practice, a wounded win, or a failed boss', async () => {
  const { awardFor, turnPlan } = await import('./rewards.js');
  const run = text => [...text].map((x,i)=>({levelId:i+1,correct:x==='+'}));
  const clean = run('++++++++++');
  assert.equal(awardFor(clean,false).id, 'perfect');
  assert.equal(awardFor(clean,true).id, 'restored');
  assert.equal(awardFor(run('+++--+++++'),false).id, 'breaker');
  assert.equal(awardFor(run('+++++++++-'),false).id, 'guard');
  assert.equal(awardFor(run('----------'),false).id, 'resolve');
  assert.equal(awardFor(run('-----+++++'),false).id, 'breaker');
  assert.equal(awardFor(run('+++++++++-'),false).bossDown,false);
  assert.equal(awardFor(run('+++++++++-').reverse(),true).bossDown,false);
  const plan=turnPlan(10,true,true);
  assert.ok(plan.forge > plan.shatter && plan.loot > plan.forge + 680);
  assert.deepEqual(turnPlan(10,false,false),{});
  assert.deepEqual(turnPlan(10,true,false,true),{});
});
test('all effect cuts stay inside the new recording and every score is present',async()=>{
  const { soundLayers, scores, scoreFor, samples } = await import('./combatSounds.js');
  const { medalFor,medalRows } = await import('./rewards.js');
  const file=name => readFileSync(new URL('../../public/audio/'+name,import.meta.url));
  const wav=file('effects.wav');
  assert.equal(wav.toString('ascii',8,12),'WAVE');
  const seconds=wav.readUInt32LE(40)/wav.readUInt32LE(28);
  let end=0;
  for(const [start,duration] of Object.values(samples)){
    assert.ok(start>=end && duration>0 && start+duration<seconds);
    end=start+duration;
  }
  const themes = ['watch','breach','cipher','sky','core','dawn'];
  assert.deepEqual(Object.keys(scores),themes);
  assert.equal(scoreFor('report',10,false),'watch');
  assert.equal(scoreFor('report',10,true),'dawn');
  const cues = ['click','card','choose-male','choose-female','forge','armor','shatter','victory','repair','loot-male','loot-female','boss'];
  const medals = medalRows.flatMap(id=>['male','female'].map(hero=>medalFor(id,hero)));
  assert.deepEqual(medals.map(m=>m.frame),Array.from({length:10},(_,index)=>index));
  assert.equal(new Set(medals.map(m=>m.position)).size,10);
  assert.equal(new Set(medals.map(m=>JSON.stringify(soundLayers(m.sound)))).size,10);
  cues.push(...medals.map(m=>m.sound));
  for(let i=1;i<=10;i++){
    assert.equal(scoreFor('battle',i),themes[Math.ceil(i/3)]);
    for(const id of ['male','female'])for(const hit of [false,true])cues.push(combatSound(i,id,hit));
  }
  for(const name of themes) assert.ok(file(name+'.mp3').length>40000);
  for (const cue of new Set(cues)) for(let rank=1;rank<=4;rank++) {
    const parts=soundLayers(cue,rank);
    assert.ok(parts.length>0,cue);
    for(const part of parts){
      const [start,duration]=samples[part.sample];
      assert.ok(part.start>=start && part.duration>0 && part.start+part.duration<=start+duration+.00001);
      assert.ok(part.rate>.5 && part.rate<2 && part.gain>0 && part.gain<=1 && part.delay>=0);
    }
  }
});
