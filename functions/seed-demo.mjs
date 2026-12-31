// This fixture can only connect to the loopback emulators.
process.env.GCLOUD_PROJECT = 'demo-battle';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const { handle } = await import('./index.mjs');
const { getAuth } = await import('firebase-admin/auth');
const { getFirestore } = await import('firebase-admin/firestore');
const email = 'manager@example.test';
const user = await getAuth()
  .getUserByEmail(email)
  .catch(async (e) => {
    if (e.code !== 'auth/user-not-found') throw e;
    return getAuth().createUser({ email, emailVerified: true, displayName: 'Demo manager' });
  });
if (!user.providerData.some((p) => p.providerId === 'google.com'))
  await getAuth().updateUser(user.uid, {
    providerToLink: { providerId: 'google.com', uid: '123456789012345678901', email },
  });
await getFirestore().collection('battleAdmins').doc(user.uid).set({ demo: true });
console.log(
  await handle(
    { uid: user.uid, email_verified: true, firebase: { sign_in_provider: 'google.com' } },
    {
      op: 'create',
      bank: 'incidents-2026-v1',
      name: '資安勇者 · 模擬場',
      start: Date.now() - 60000,
      end: Date.now() + 3600000,
    },
  ),
);
