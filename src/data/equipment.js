export const MAX_RANK = 4;
export const STREAK_SIZE = 3;
export const DAMAGE_THRESHOLDS = [0, 1, 3, 5, 7];

export function damageLevelFromWrongCount(wrongCount) {
  return DAMAGE_THRESHOLDS.reduce((stage, min, index) => wrongCount >= min ? index : stage, 0);
}

// Rank belongs to a run. Armor condition depends on missed questions only.
export function advanceGear(gear, correct) {
  const streak = correct ? gear.streak + 1 : 0;
  const wrongCount = gear.wrongCount + (correct ? 0 : 1);
  const promote = streak > 0 && streak % STREAK_SIZE === 0 && gear.rank < MAX_RANK;
  return {
    rank: gear.rank + Number(promote),
    streak,
    wrongCount,
    damage: damageLevelFromWrongCount(wrongCount),
  };
}

export function equipmentForRun(answers, baseline) {
  const initial = { rank: baseline?.rank ?? 1, streak: 0, wrongCount: 0, damage: 0 };
  return answers.slice(baseline?.kept ?? 0).reduce((gear, answer) => advanceGear(gear, answer.correct), initial);
}

// Keep earned gear, but the cards retained by practice are not consecutive new wins.
export function reviewBaseline(answers, baseline) {
  const { rank, wrongCount } = equipmentForRun(answers, baseline);
  return {rank, kept: answers.length - wrongCount};
}

export function armorPose({ rank, damage }) {
  return damage > 0
    ? { pack: rank + '-wear', frame: damage - 1 }
    : { pack: 'idle', frame: rank - 1 };
}
