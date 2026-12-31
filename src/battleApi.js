import { initializeApp } from 'firebase/app';
import {
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
const admin = location.pathname === '/admin';
async function init() {
  const config = local
    ? { projectId: 'demo-battle', apiKey: 'demo-key', authDomain: 'localhost' }
    : await fetch('/__/firebase/init.json').then((r) => r.json());
  const auth = getAuth(initializeApp(config, admin ? 'manager' : 'player'));
  if (local) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  if (admin) await setPersistence(auth, browserSessionPersistence);
  await auth.authStateReady();
  return auth;
}
let pending;
export async function api(op, data = {}) {
  const headers = { 'Content-Type': 'application/json', 'X-Battle': '1' };
  if (admin) {
    const auth = await (pending ||= init());
    if (op === 'logout') return signOut(auth);
    if (op === 'login') return signInWithPopup(auth, new GoogleAuthProvider());
    if (!auth.currentUser) throw Error('請登入');
    headers.Authorization = 'Bearer ' + (await auth.currentUser.getIdToken());
  }
  const response = await fetch('/api/battle', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...data, op }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('對戰服務未連線');
  const result = await response.json();
  if (!response.ok) throw Error(result.error || '請重試');
  return result;
}
