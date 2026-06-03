import { firebaseEnabled, getFirebaseDb, getFirebaseAuth } from './firebaseClient.js';

const env = import.meta.env || {};
const EVENT_ID = env.VITE_EVENT_ID || '2026-security-week';
const EVENT_SALT = env.VITE_EVENT_SALT || 'mvp-local-salt';
const LOCAL_RUNS_KEY = 'cyberHero.playerRuns.v1';
const LOCAL_LEADERBOARD_KEY = 'cyberHero.leaderboard.v1';
const LOCAL_EVENT_KEY = 'cyberHero.eventStatus.v1';
const PENDING_RUNS_KEY = 'cyberHero.pendingRuns.v1';
const LEADERBOARD_SOURCE = {
  FIREBASE: 'firebase',
  LOCAL: 'local',
  LOCAL_FALLBACK: 'local-fallback',
};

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

function readLocalLeaderboardEntries() {
  return Object.values(readLocalJson(LOCAL_LEADERBOARD_KEY, {}));
}

function normalizeLocale(locale) {
  if (locale === 'zh-Hant') return 'zh-TW';
  return locale || 'zh-TW';
}

function classifyRemoteSaveError(error) {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '');
  const lowerMessage = message.toLowerCase();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }
  if (code.includes('permission-denied') || lowerMessage.includes('permission')) {
    return 'permission-denied';
  }
  if (code.includes('unavailable') || lowerMessage.includes('network') || lowerMessage.includes('offline')) {
    return 'network-unavailable';
  }
  if (code.includes('failed-precondition') || lowerMessage.includes('index')) {
    return 'firestore-precondition';
  }
  return 'remote-write-failed';
}

function describeSaveFailureReason(reason) {
  const labels = {
    offline: '裝置目前離線',
    'permission-denied': 'Firestore 規則或活動時間限制拒絕寫入',
    'network-unavailable': 'Firebase 連線暫時不可用',
    'firestore-precondition': 'Firestore 查詢索引或前置條件尚未完成',
    'remote-write-failed': 'Firebase 遠端寫入失敗',
  };
  return labels[reason] || labels['remote-write-failed'];
}

function serializePendingRun(pendingRun) {
  return {
    ...pendingRun,
    runPayload: serializeLocalDates(pendingRun.runPayload),
    leaderboardEntry: serializeLocalDates(pendingRun.leaderboardEntry),
    queuedAt: new Date().toISOString(),
    attempts: pendingRun.attempts || 0,
  };
}

function restorePendingRun(pendingRun) {
  return {
    ...pendingRun,
    runPayload: {
      ...pendingRun.runPayload,
      language: normalizeLocale(pendingRun.runPayload.language),
      consentAcceptedAt: new Date(pendingRun.runPayload.consentAcceptedAt),
      startedAt: new Date(pendingRun.runPayload.startedAt),
      completedAt: new Date(pendingRun.runPayload.completedAt),
    },
    leaderboardEntry: {
      ...pendingRun.leaderboardEntry,
      completedAt: new Date(pendingRun.leaderboardEntry.completedAt),
    },
  };
}

function enqueuePendingRun(runId, runPayload, leaderboardEntry, error) {
  const reason = classifyRemoteSaveError(error);
  const pendingRuns = readLocalJson(PENDING_RUNS_KEY, []);
  const nextRuns = pendingRuns.filter((pendingRun) => pendingRun.runId !== runId);
  nextRuns.push(serializePendingRun({
    runId,
    runPayload,
    leaderboardEntry,
    reason,
    reasonLabel: describeSaveFailureReason(reason),
    lastError: error?.message || '',
  }));
  writeLocalJson(PENDING_RUNS_KEY, nextRuns);
  return reason;
}

async function writeCompletedRunToFirebase(runId, runPayload, leaderboardEntry) {
  const {
    doc,
    runTransaction,
    serverTimestamp,
  } = await import('firebase/firestore');
  const db = await getFirebaseDb();
  const runRef = doc(db, 'playerRuns', runId);
  const leaderboardRef = doc(db, 'leaderboard', runPayload.employeeKey);

  await runTransaction(db, async (transaction) => {
    const leaderboardSnapshot = await transaction.get(leaderboardRef);
    transaction.set(runRef, { ...runPayload, createdAt: serverTimestamp() });
    if (!leaderboardSnapshot.exists() || isBetterScore(leaderboardEntry, leaderboardSnapshot.data())) {
      transaction.set(leaderboardRef, { ...leaderboardEntry, updatedAt: serverTimestamp() });
    }
  });
}

function sha256Fallback(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = 'length';
  let i, j;
  let result = '';

  const words = [];
  const asciiLength = ascii[lengthProperty] * 8;
  
  let hash = sha256Fallback.h = sha256Fallback.h || [];
  let k = sha256Fallback.k = sha256Fallback.k || [];
  let primeCounter = k[lengthProperty];

  const isPrime = (n) => {
    for (let factor = 2; factor * factor <= n; factor++) {
      if (n % factor === 0) return false;
    }
    return true;
  };

  let candidate = 2;
  while (primeCounter < 64) {
    if (isPrime(candidate)) {
      hash[primeCounter] = (mathPow(candidate, .5) * maxWord) | 0;
      k[primeCounter] = (mathPow(candidate, 1/3) * maxWord) | 0;
      primeCounter++;
    }
    candidate++;
  }
  
  const h = hash.slice(0, 8);
  let paddedAscii = ascii + '\x80';
  while ((paddedAscii[lengthProperty] % 64) !== 56) {
    paddedAscii += '\x00';
  }
  
  for (i = 0; i < paddedAscii[lengthProperty]; i++) {
    j = paddedAscii.charCodeAt(i);
    if (j >> 8) throw new Error('ASCII only');
    words[i >> 2] |= j << ((3 - i % 4) * 8);
  }
  
  words[words[lengthProperty]] = ((asciiLength / maxWord) | 0);
  words[words[lengthProperty]] = (asciiLength);
  
  for (j = 0; j < words[lengthProperty]; ) {
    const w = words.slice(j, j += 16);
    const oldHash = h.slice(0);
    
    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      const ch = (h[4] & h[5]) ^ (~h[4] & h[6]);
      const maj = (h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]);
      
      const temp1 = h[7] + (rightRotate(h[4], 6) ^ rightRotate(h[4], 11) ^ rightRotate(h[4], 25)) + ch + k[i] + (w[i] = (i < 16 ? w[i] : (w[i - 16] + s0 + w[i - 7] + s1) | 0));
      const temp2 = (rightRotate(h[0], 2) ^ rightRotate(h[0], 13) ^ rightRotate(h[0], 22)) + maj;
      
      h.unshift((temp1 + temp2) | 0);
      h[4] = (h[4] + temp1) | 0;
      h.pop();
    }
    
    for (i = 0; i < 8; i++) {
      h[i] = (h[i] + oldHash[i]) | 0;
    }
  }
  
  for (i = 0; i < 8; i++) {
    let byte = h[i];
    if (byte < 0) byte += maxWord;
    result += byte.toString(16).padStart(8, '0');
  }
  return result;
}

async function sha256Hex(value) {
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function') {
      const bytes = new TextEncoder().encode(value);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (err) {
    console.warn('Web Crypto API failed, falling back to pure JS SHA-256:', err);
  }
  return sha256Fallback(value);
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

function mapFirebaseLeaderboardDoc(entry) {
  const data = entry.data();
  const completedAt = data.completedAt?.toDate?.()?.toISOString?.() || data.completedAt;
  return {
    employeeKey: data.employeeKey,
    nickname: data.nickname,
    difficulty: data.difficulty || 'normal',
    score: data.score,
    durationSeconds: data.durationSeconds,
    duration: formatDurationSeconds(data.durationSeconds),
    hero: data.characterType === 'female' ? '女勇者' : '男勇者',
    characterType: data.characterType,
    completedAt,
  };
}

export async function getLeaderboardSnapshot(limit = 10, { allowLocalFallback = true } = {}) {
  if (!firebaseEnabled) {
    const entries = readLocalLeaderboardEntries();
    return {
      entries: rankEntries(entries, limit),
      source: LEADERBOARD_SOURCE.LOCAL,
      isFallback: false,
    };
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
    const firebaseEntries = snapshot.docs.map(mapFirebaseLeaderboardDoc);

    return {
      entries: rankEntries(firebaseEntries, limit),
      source: LEADERBOARD_SOURCE.FIREBASE,
      isFallback: false,
    };
  } catch (error) {
    if (!allowLocalFallback) throw error;
    console.warn('Firebase leaderboard fetch failed, falling back to local storage:', error);
    const entries = readLocalLeaderboardEntries();
    return {
      entries: rankEntries(entries, limit),
      source: LEADERBOARD_SOURCE.LOCAL_FALLBACK,
      isFallback: true,
      error: error.message,
    };
  }
}

export async function getTopLeaderboard(limit = 10) {
  const snapshot = await getLeaderboardSnapshot(limit);
  return snapshot.entries;
}

export async function saveCompletedRun({ player, difficulty = 'normal', hero, answers, cards, startedAt, completedAt, levels }) {
  const completedDate = new Date(completedAt);
  const employeeNo = `M${player.employeeId}`;
  const employeeKey = await sha256Hex(`${employeeNo}:${EVENT_SALT}`);
  const runId = globalThis.crypto.randomUUID();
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
      selectedOption: answer.selectedOptionId || level.optionIds?.[answer.selected] || String.fromCharCode(65 + answer.selected),
      correctOption: answer.correctOptionId || level.optionIds?.[level.answerIndex] || String.fromCharCode(65 + level.answerIndex),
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
    language: normalizeLocale(player.locale),
    difficulty,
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
    clientVersion: env.VITE_APP_VERSION || '0.1.0',
  };

  const leaderboardEntry = {
    eventId: EVENT_ID,
    employeeKey,
    bestRunId: runId,
    nickname: runPayload.nickname,
    difficulty,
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
    await writeCompletedRunToFirebase(runId, runPayload, leaderboardEntry);
    return { runId, source: 'firebase' };
  } catch (err) {
    console.error('Remote score save failed, queued for retry:', err);
    const reason = enqueuePendingRun(runId, runPayload, leaderboardEntry, err);
    return {
      runId,
      source: 'pending-sync',
      reason,
      reasonLabel: describeSaveFailureReason(reason),
      error: err.message,
    };
  }
}

export async function syncPendingRuns() {
  if (!firebaseEnabled) return { synced: 0, remaining: 0 };

  const pendingRuns = readLocalJson(PENDING_RUNS_KEY, []);
  if (pendingRuns.length === 0) return { synced: 0, remaining: 0 };

  const remaining = [];
  let synced = 0;

  for (const pendingRun of pendingRuns) {
    try {
      const restoredRun = restorePendingRun(pendingRun);
      await writeCompletedRunToFirebase(
        restoredRun.runId,
        restoredRun.runPayload,
        restoredRun.leaderboardEntry,
      );
      synced += 1;
    } catch (error) {
      remaining.push({
        ...pendingRun,
        attempts: (pendingRun.attempts || 0) + 1,
        lastError: error.message,
        lastAttemptAt: new Date().toISOString(),
      });
    }
  }

  writeLocalJson(PENDING_RUNS_KEY, remaining);
  return { synced, remaining: remaining.length };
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

export function getLocalSyncDiagnostics() {
  const runs = readLocalJson(LOCAL_RUNS_KEY, []);
  const leaderboard = readLocalJson(LOCAL_LEADERBOARD_KEY, {});
  const pendingRuns = readLocalJson(PENDING_RUNS_KEY, []);
  const latestPending = pendingRuns.at(-1);

  return {
    localRunsCount: runs.length,
    localLeaderboardCount: Object.keys(leaderboard).length,
    pendingCount: pendingRuns.length,
    latestPendingReason: latestPending?.reasonLabel || '',
    latestPendingError: latestPending?.lastError || latestPending?.lastErrorMessage || '',
    latestPendingAttempts: latestPending?.attempts || 0,
  };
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
    'difficulty',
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
  if (env.VITE_USE_FIREBASE_EMULATOR === 'true') {
    const host = (typeof window !== 'undefined' && window.location.hostname) || env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    const port = env.VITE_FIRESTORE_EMULATOR_PORT || 8080;
    const projectId = env.VITE_FIREBASE_PROJECT_ID || 'cyber-hero-level-up';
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

export function leaderboardToCsv(entries) {
  const headers = ['rank', 'nickname', 'difficulty', 'score', 'durationSeconds', 'duration', 'hero', 'completedAt'];
  const lines = entries.map((entry) =>
    headers
      .map((header) => csvCell(entry[header]))
      .join(','),
  );
  return [headers.join(','), ...lines].join('\n');
}

export async function clearLeaderboard() {
  if (!firebaseEnabled) {
    writeLocalJson(LOCAL_RUNS_KEY, []);
    writeLocalJson(LOCAL_LEADERBOARD_KEY, {});
    return { source: 'local' };
  }

  try {
    const { collection, getDocs, doc, writeBatch } = await import('firebase/firestore');
    const db = await getFirebaseDb();

    // Delete in chunks of 500
    const deleteCollection = async (collectionName) => {
      const snap = await getDocs(collection(db, collectionName));
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 500) {
        const batch = writeBatch(db);
        const chunk = docs.slice(i, i + 500);
        chunk.forEach((docSnap) => {
          batch.delete(doc(db, collectionName, docSnap.id));
        });
        await batch.commit();
      }
    };

    await deleteCollection('playerRuns');
    await deleteCollection('leaderboard');
    return { source: 'firebase' };
  } catch (error) {
    console.error('Firebase clear leaderboard failed:', error);
    throw error;
  }
}
