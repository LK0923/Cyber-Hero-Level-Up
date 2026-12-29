import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { beforeEach, test } from 'node:test';

import { getLeaderboardSnapshot, getLocalSyncDiagnostics, getTopLeaderboard, saveCompletedRun } from './gameService.js';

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

function makePlayer(employeeId, nickname, locale = 'zh-TW') {
  return {
    employeeId,
    name: `Tester ${employeeId}`,
    nickname,
    locale,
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

async function saveRun({ employeeId, nickname, heroId, correctCount, durationSeconds, startedAtOffsetSeconds = 0, locale = 'zh-TW' }) {
  const startedAt = Date.UTC(2026, 5, 2, 8, 0, startedAtOffsetSeconds);
  const completedAt = startedAt + durationSeconds * 1000;

  return saveCompletedRun({
    player: makePlayer(employeeId, nickname, locale),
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

test('leaderboard snapshot reports local source and diagnostics in offline mode', async () => {
  await saveRun({
    employeeId: '0003',
    nickname: 'C local',
    heroId: 'male',
    correctCount: 6,
    durationSeconds: 180,
  });

  const snapshot = await getLeaderboardSnapshot(10);
  const diagnostics = getLocalSyncDiagnostics();

  assert.equal(snapshot.source, 'local');
  assert.equal(snapshot.isFallback, false);
  assert.equal(snapshot.entries.length, 1);
  assert.equal(diagnostics.localRunsCount, 1);
  assert.equal(diagnostics.localLeaderboardCount, 1);
  assert.equal(diagnostics.pendingCount, 0);
});

test('saveCompletedRun normalizes legacy zh-Hant locale to zh-TW', async () => {
  await saveRun({
    employeeId: '0004',
    nickname: 'D locale',
    heroId: 'male',
    correctCount: 10,
    durationSeconds: 45,
    locale: 'zh-Hant',
  });

  const runs = JSON.parse(window.localStorage.getItem(LOCAL_RUNS_KEY));

  assert.equal(runs.length, 1);
  assert.equal(runs[0].language, 'zh-TW');
});

test('PWA install name is 我持續升級', async () => {
  const manifest = JSON.parse(await readFile(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'));
  const indexHtml = await readFile(new URL('../../index.html', import.meta.url), 'utf8');

  assert.equal(manifest.name, '我持續升級');
  assert.equal(manifest.short_name, '我持續升級');
  assert.match(indexHtml, /<meta name="application-name" content="我持續升級" \/>/);
  assert.match(indexHtml, /<meta name="apple-mobile-web-app-title" content="我持續升級" \/>/);
  assert.match(indexHtml, /<title>我持續升級<\/title>/);
});

test('saved damage matches worn gear independently of the pass threshold', async () => {
  const expected = [0,1,1,2,2,3,3,4,4,4,4];
  for (let wrong=0; wrong<=10; wrong++) {
    await saveRun({employeeId:'0001',nickname:'Gear test',heroId:'female',correctCount:10-wrong,durationSeconds:32});
    const runs = JSON.parse(window.localStorage.getItem(LOCAL_RUNS_KEY));
    const row = runs.find(r => r.wrongCount === wrong);
    assert.equal(row.damageLevel,expected[wrong]);
    assert.equal(row.score,100-10*wrong);
  }
});
