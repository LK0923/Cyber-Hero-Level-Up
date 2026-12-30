import { practiceIds } from './practice.js';

// Rows of the medal atlas. Each row has a swordsman and a mage.
export const medalRows = ['perfect','restored','breaker','guard','resolve'];

export function medalFor(id, heroId) {
  const row = medalRows.indexOf(id);
  const column = Number(heroId === 'female');
  return {
    frame: row * 2 + column,
    position: column * 100 + '% ' + row * 25 + '%',
    sound: 'medal-' + id + '-' + heroId,
  };
}

// Retry appends the old wins first. Array position no longer equals stage ID.
export function awardFor(answers, reviewed) {
  const cleared = new Set(answers.filter(a => a.correct).map(a => a.levelId));
  const complete = practiceIds.every(id => cleared.has(id));
  const bossDown = cleared.has(10);
  const id = complete ? (reviewed ? 'restored' : 'perfect') :
    bossDown ? 'breaker' : cleared.size >= 7 ? 'guard' : 'resolve';
  return { id, complete, bossDown, cleared };
}

// Phaser time in ms. The scene owns all cues, including the rare last-question
// promotion. A preview has no progression and can never grant a card.
export function turnPlan(stage, correct, promoted, preview = false) {
  if (!correct || preview) return {};
  const finale = stage === 10;
  const start = finale ? 1660 : 590;
  return {
    ...(finale ? { shatter: 850 } : {}),
    ...(promoted ? { forge: start } : {}),
    loot: start + (promoted ? 1480 : 0),
  };
}
