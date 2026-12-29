// The guide and the real encounter use the same sound cue for each action.
const hits = ['shield','lock','seal','disconnect','cut','scan','update','revoke','cloud','purify'];
const counters = ['crack','alarm','ghost','alarm','crack','ghost','alarm','crack','ghost','boss'];

export function combatSound(stage, heroId, correct) {
  if (!correct) return counters[stage-1];
  if (stage === 1 && heroId === 'female') return 'crystal';
  return hits[stage-1];
}
