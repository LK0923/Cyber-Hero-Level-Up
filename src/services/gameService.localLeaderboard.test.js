import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { getTopLeaderboard, saveCompletedRun } from './gameService.js';

const LOCAL_RUNS_KEY = 'cyberHero.playerRuns.v1';
const LOCAL_LEADERBOARD_KEY = 'cyberHero.leaderboard.v1';

function createLocalStorageMock() {
  const store = new Map();
  return {
    clear() {
      store.clear();
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    removeItem(key) {
      store.delete(key);
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
  };
}

function makePlayer(employeeId, nickname) {
  return {
    employeeId,
    name: `Tester ${employeeId}`,
    nickname,
    locale: 'zh-TW',
    consentAcceptedAt: '2026-06-02T08:00:00.000Z',
  };
}

function makeHero(id) {
  return { id };
}

function makeLevels(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    key: `stage-${index + 1}`,
    bossKey: `boss-${index + 1}`,
    topic: `topic-${index + 1}`,
    answerIndex: 0,
    optionIds: ['A', 'B', 'C'],
  }));
}

function makeAnswers(correctCount, total = 10) {
  return Array.from({ length: total }, (_, index) => ({
    levelId: index + 1,
    selected: index < correctCount ? 0 : 1,
    selectedOptionId: index < correctCount ? 'A' : 'B',
    correctOptionId: 'A',
    correct: index < correctCount,
    answeredAt: new Date(Date.UTC(2026, 5, 2, 8, 0, index + 1)).toISOString(),
  }));
}

async function saveRun({ employeeId, nickname, heroId, correctCount, durationSeconds, startedAtOffsetSeconds = 0 }) {
  const startedAt = Date.UTC(2026, 5, 2, 8, 0, startedAtOffsetSeconds);
  const completedAt = startedAt + durationSeconds * 1000;

  return saveCompletedRun({
    player: makePlayer(employeeId, nickname),
    difficulty: 'normal',
    hero: makeHero(heroId),
    answers: makeAnswers(correctCount),
    cards: [],
    startedAt,
    completedAt,
    levels: makeLevels(10),
  });
}

beforeEach(() => {
  globalThis.window = {
    localStorage: createLocalStorageMock(),
  };
});

test('local leaderboard keeps each employee best score and matching hero', async () => {
  await saveRun({
    employeeId: '0001',
    nickname: 'A male first',
    heroId: 'male',
    correctCount: 7,
    durationSeconds: 100,
  });
  await saveRun({
    employeeId: '0002',
    nickname: 'B female best',
    heroId: 'female',
    correctCount: 9,
    durationSeconds: 140,
  });
  await saveRun({
    employeeId: '0001',
    nickname: 'A female best',
    heroId: 'female',
    correctCount: 8,
    durationSeconds: 90,
    startedAtOffsetSeconds: 200,
  });
  await saveRun({
    employeeId: '0002',
    nickname: 'B male slower',
    heroId: 'male',
    correctCount: 9,
    durationSeconds: 200,
    startedAtOffsetSeconds: 400,
  });

  const runs = JSON.parse(window.localStorage.getItem(LOCAL_RUNS_KEY));
  const leaderboard = JSON.parse(window.localStorage.getItem(LOCAL_LEADERBOARD_KEY));
  const entries = await getTopLeaderboard(10);

  assert.equal(runs.length, 4);
  assert.equal(Object.keys(leaderboard).length, 2);
  assert.equal(new Set(entries.map((entry) => entry.employeeKey)).size, 2);

  const employeeOneBest = entries.find((entry) => entry.nickname === 'A female best');
  assert.equal(employeeOneBest.score, 80);
  assert.equal(employeeOneBest.characterType, 'female');

  const employeeTwoBest = entries.find((entry) => entry.nickname === 'B female best');
  assert.equal(employeeTwoBest.score, 90);
  assert.equal(employeeTwoBest.durationSeconds, 140);
  assert.equal(employeeTwoBest.characterType, 'female');
});
