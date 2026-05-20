import { firebaseEnabled, getFirebaseDb, getFirebaseAuth } from './firebaseClient.js';

const EVENT_ID = import.meta.env.VITE_EVENT_ID || '2026-security-week';
const EVENT_SALT = import.meta.env.VITE_EVENT_SALT || 'mvp-local-salt';
const LOCAL_RUNS_KEY = 'cyberHero.playerRuns.v1';
const LOCAL_LEADERBOARD_KEY = 'cyberHero.leaderboard.v1';
const LOCAL_EVENT_KEY = 'cyberHero.eventStatus.v1';

const defaultEventStatus = {
  isOpen: true,
  mode: 'open',
  message: '活動開放中，準備升級！',
  allowLeaderboardAfterClose: true,
  source: firebaseEnabled ? 'firebase-default' : 'local',
};

function readLocalJson(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function secondsBetween(startedAt, completedAt) {
  return Math.max(1, Math.floor((completedAt - startedAt) / 1000));
}

function damageLevelFromWrongCount(wrongCount) {
  if (wrongCount <= 0) return 0;
  if (wrongCount <= 2) return 1;
  if (wrongCount <= 4) return 2;
  if (wrongCount <= 6) return 3;
  return 4;
}

function isBetterScore(nextEntry, currentEntry) {
  if (!currentEntry) return true;
  if (nextEntry.score !== currentEntry.score) return nextEntry.score > currentEntry.score;
  if (nextEntry.durationSeconds !== currentEntry.durationSeconds) {
    return nextEntry.durationSeconds < currentEntry.durationSeconds;
  }
  return timestampMs(nextEntry.completedAt) < timestampMs(currentEntry.completedAt);
}

function timestampMs(value) {
  if (value?.toDate) return value.toDate().getTime();
  if (value instanceof Date) return value.getTime();
  return new Date(value).getTime();
}

function rankEntries(entries, limit = 10) {
  return entries
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.durationSeconds - b.durationSeconds ||
        new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime(),
    )
    .slice(0, limit)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function getEventStatus() {
  if (!firebaseEnabled) {
    return readLocalJson(LOCAL_EVENT_KEY, defaultEventStatus);
  }

  try {
    const { doc, getDoc } = await import('firebase/firestore');
    const db = await getFirebaseDb();
    const snapshot = await getDoc(doc(db, 'appConfig', 'eventStatus'));
    if (!snapshot.exists()) return { ...defaultEventStatus, source: 'firebase-missing-doc' };
    return { ...snapshot.data(), source: 'firebase' };
  } catch (error) {
    return {
      ...readLocalJson(LOCAL_EVENT_KEY, defaultEventStatus),
      source: 'fallback-after-error',
      error: error.message,
    };
  }
}

export function eventAllowsPlay(status) {
  if (!status) return false;
  if (status.mode !== 'open' || status.isOpen !== true) return false;

  const now = Date.now();
  const startAt = status.startAt?.toDate?.() || (status.startAt ? new Date(status.startAt) : null);
  const endAt = status.endAt?.toDate?.() || (status.endAt ? new Date(status.endAt) : null);

  if (startAt && now < startAt.getTime()) return false;
  if (endAt && now > endAt.getTime()) return false;
  return true;
}

export async function getTopLeaderboard(limit = 10) {
  if (!firebaseEnabled) {
    const entries = Object.values(readLocalJson(LOCAL_LEADERBOARD_KEY, {}));
    return rankEntries(entries, limit);
  }

  try {
    const {
      collection,
      getDocs,
      limit: limitQuery,
      orderBy,
      query,
    } = await import('firebase/firestore');
    const db = await getFirebaseDb();
    const leaderboardQuery = query(
      collection(db, 'leaderboard'),
      orderBy('score', 'desc'),
      orderBy('durationSeconds', 'asc'),
      orderBy('completedAt', 'asc'),
      limitQuery(limit),
    );
    const snapshot = await getDocs(leaderboardQuery);

    return snapshot.docs.map((entry, index) => {
      const data = entry.data();
      const completedAt = data.completedAt?.toDate?.()?.toISOString?.() || data.completedAt;
      return {
        rank: index + 1,
        nickname: data.nickname,
        score: data.score,
        durationSeconds: data.durationSeconds,
        duration: formatDurationSeconds(data.durationSeconds),
        hero: data.characterType === 'female' ? '女勇者' : '男勇者',
        completedAt,
      };
    });
  } catch (error) {
    console.warn('Firebase leaderboard fetch failed, falling back to local storage:', error);
    const entries = Object.values(readLocalJson(LOCAL_LEADERBOARD_KEY, {}));
    return rankEntries(entries, limit);
  }
}

export async function saveCompletedRun({ player, hero, answers, cards, startedAt, completedAt, levels }) {
  const completedDate = new Date(completedAt);
  const employeeNo = `M${player.employeeId}`;
  const employeeKey = await sha256Hex(`${employeeNo}:${EVENT_SALT}`);
  const runId = crypto.randomUUID();
  const correctCount = answers.filter((answer) => answer.correct).length;
  const wrongCount = answers.length - correctCount;
  const durationSeconds = secondsBetween(startedAt, completedAt);
  const damageLevel = damageLevelFromWrongCount(wrongCount);
  const score = correctCount * 10;

  const answerRows = answers.map((answer, index) => {
    const level = levels.find((item) => item.id === answer.levelId) || levels[index];
    return {
      stageNo: level.id,
      questionId: level.key,
      bossKey: level.bossKey,
      topic: level.topic,
      selectedOption: level.optionIds?.[answer.selected] || String.fromCharCode(65 + answer.selected),
      correctOption: level.optionIds?.[level.answerIndex] || String.fromCharCode(65 + level.answerIndex),
      isCorrect: answer.correct,
      answeredAtOffsetSeconds: Math.max(0, Math.floor((new Date(answer.answeredAt).getTime() - startedAt) / 1000)),
    };
  });

  const runPayload = {
    eventId: EVENT_ID,
    employeeNo,
    employeeKey,
    realName: player.name.trim(),
    nickname: player.nickname.trim(),
    language: player.locale || 'zh-TW',
    characterType: hero.id,
    consentAccepted: true,
    consentAcceptedAt: new Date(player.consentAcceptedAt || completedAt),
    score,
    correctCount,
    wrongCount,
    durationSeconds,
    damageLevel,
    skillCardKeys: cards.map((card) => card.key || card.name),
    answers: answerRows,
    startedAt: new Date(startedAt),
    completedAt: completedDate,
    clientVersion: import.meta.env.VITE_APP_VERSION || '0.1.0',
  };

  const leaderboardEntry = {
    eventId: EVENT_ID,
    employeeKey,
    bestRunId: runId,
    nickname: runPayload.nickname,
    characterType: hero.id,
    score,
    correctCount,
    durationSeconds,
    completedAt: completedDate,
  };

  if (!firebaseEnabled) {
    const runs = readLocalJson(LOCAL_RUNS_KEY, []);
    const leaderboard = readLocalJson(LOCAL_LEADERBOARD_KEY, {});
    const localRun = { ...serializeLocalDates(runPayload), runId, createdAt: completedDate.toISOString() };
    const localEntry = { ...serializeLocalDates(leaderboardEntry), duration: formatDurationSeconds(durationSeconds) };

    runs.push(localRun);
    if (isBetterScore(localEntry, leaderboard[employeeKey])) {
      leaderboard[employeeKey] = localEntry;
    }
    writeLocalJson(LOCAL_RUNS_KEY, runs);
    writeLocalJson(LOCAL_LEADERBOARD_KEY, leaderboard);
    return { runId, source: 'local' };
  }

  try {
    const {
      doc,
      runTransaction,
      serverTimestamp,
    } = await import('firebase/firestore');
    const db = await getFirebaseDb();
    const runRef = doc(db, 'playerRuns', runId);
    const leaderboardRef = doc(db, 'leaderboard', employeeKey);

    await runTransaction(db, async (transaction) => {
      const leaderboardSnapshot = await transaction.get(leaderboardRef);
      transaction.set(runRef, { ...runPayload, createdAt: serverTimestamp() });
      if (!leaderboardSnapshot.exists() || isBetterScore(leaderboardEntry, leaderboardSnapshot.data())) {
        transaction.set(leaderboardRef, { ...leaderboardEntry, updatedAt: serverTimestamp() });
      }
    });

    return { runId, source: 'firebase' };
  } catch (err) {
    console.error('Firebase save failed, falling back to local storage:', err);
    const runs = readLocalJson(LOCAL_RUNS_KEY, []);
    const leaderboard = readLocalJson(LOCAL_LEADERBOARD_KEY, {});
    const localRun = { ...serializeLocalDates(runPayload), runId, createdAt: completedDate.toISOString() };
    const localEntry = { ...serializeLocalDates(leaderboardEntry), duration: formatDurationSeconds(durationSeconds) };

    runs.push(localRun);
    if (isBetterScore(localEntry, leaderboard[employeeKey])) {
      leaderboard[employeeKey] = localEntry;
    }
    writeLocalJson(LOCAL_RUNS_KEY, runs);
    writeLocalJson(LOCAL_LEADERBOARD_KEY, leaderboard);
    return { runId, source: 'local-fallback' };
  }
}

export async function getAdminRuns() {
  if (!firebaseEnabled) return readLocalJson(LOCAL_RUNS_KEY, []);

  const {
    collection,
    getDocs,
    limit: limitQuery,
    orderBy,
    query,
  } = await import('firebase/firestore');
  const db = await getFirebaseDb();
  const runsQuery = query(
    collection(db, 'playerRuns'),
    orderBy('completedAt', 'desc'),
    limitQuery(500),
  );
  const snapshot = await getDocs(runsQuery);
  return snapshot.docs.map((entry) => serializeLocalDates({ runId: entry.id, ...entry.data() }));
}

export async function seedLocalEventStatus(status) {
  if (firebaseEnabled) {
    const { doc, serverTimestamp, setDoc } = await import('firebase/firestore');
    const db = await getFirebaseDb();
    await setDoc(doc(db, 'appConfig', 'eventStatus'), {
      ...status,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  writeLocalJson(LOCAL_EVENT_KEY, status);
}

export function formatDurationSeconds(totalSeconds) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
  const seconds = String(safeSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function runsToCsv(runs) {
  const headers = [
    'eventId',
    'runId',
    'employeeNo',
    'realName',
    'nickname',
    'language',
    'characterType',
    'score',
    'correctCount',
    'wrongCount',
    'durationSeconds',
    'damageLevel',
    'completedAt',
    'clientVersion',
    ...Array.from({ length: 10 }, (_, index) => `q${String(index + 1).padStart(2, '0')}`),
  ];

  const lines = runs.map((run) =>
    headers
      .map((header) => {
        if (/^q\d{2}$/.test(header)) {
          const index = Number(header.slice(1)) - 1;
          const answer = run.answers?.[index];
          return csvCell(answer ? `${answer.selectedOption}/${answer.isCorrect}` : '');
        }
        return csvCell(run[header]);
      })
      .join(','),
  );

  return [headers.join(','), ...lines].join('\n');
}

function csvCell(value) {
  if (value == null) return '';
  const text = String(value);
  if (!/[",\n]/.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

function serializeLocalDates(value) {
  return Object.fromEntries(
    Object.entries(value).map(([key, entryValue]) => [
      key,
      entryValue?.toDate?.()?.toISOString?.() ||
        (entryValue instanceof Date ? entryValue.toISOString() : entryValue),
    ]),
  );
}

export async function signInAdmin(email, password) {
  if (!firebaseEnabled) return { uid: 'mock-admin', email };
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  const auth = await getFirebaseAuth();
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function registerAdmin(email, password) {
  if (!firebaseEnabled) return { uid: 'mock-admin', email };
  const { createUserWithEmailAndPassword } = await import('firebase/auth');
  const auth = await getFirebaseAuth();
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  // In emulator mode, bypass rules using REST API to seed the admin user document
  if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true') {
    const host = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    const port = import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 8080;
    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'cyber-hero-level-up';
    const url = `http://${host}:${port}/v1/projects/${projectId}/databases/(default)/documents/adminUsers/${user.uid}`;
    
    await fetch(url, {
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          email: { stringValue: user.email },
          isAdmin: { booleanValue: true },
          createdAt: { timestampValue: new Date().toISOString() },
        },
      }),
    });
  } else {
    // In production, write directly using firestore SDK (assumes current user already has admin permission, e.g. self-provisioning if allowed, or logs error)
    const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
    const db = await getFirebaseDb();
    await setDoc(doc(db, 'adminUsers', user.uid), {
      email: user.email,
      isAdmin: true,
      createdAt: serverTimestamp(),
    });
  }

  return user;
}

export async function signOutAdmin() {
  if (!firebaseEnabled) return;
  const auth = await getFirebaseAuth();
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

export async function onAdminAuthStateChanged(callback) {
  if (!firebaseEnabled) {
    callback({ uid: 'mock-admin', email: 'admin@local' });
    return () => {};
  }
  const auth = await getFirebaseAuth();
  const { onAuthStateChanged } = await import('firebase/auth');
  return onAuthStateChanged(auth, callback);
}

