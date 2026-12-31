import { incidentBank, incidentKey } from './banks.mjs';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { randomInt, randomBytes, createHash } from 'node:crypto';
import { answer, check, day, Invalid, joinable, key, rank } from './space.mjs';

import { boardCache, limiter } from './limits.mjs';

const readBoard = boardCache();
const allow = limiter();
initializeApp();
const db = getFirestore();
const spaces = db.collection('battleSpaces');
const region = 'us-central1';
const text = (v, n) => {
  check(typeof v === 'string' && v.trim().length && v.trim().length <= n && !/\p{Cc}/u.test(v));
  return v.trim();
};
const decode = (snap) => snap.docs.map((d) => d.data());
const audit = (uid, op, code) => db.collection('battleAudit').add({ uid, op, code, at: Date.now() });
async function create(uid, p) {
  const { start, end } = p;
  check(
    Number.isSafeInteger(start) &&
      Number.isSafeInteger(end) &&
      start < end &&
      end > Date.now() &&
      end < 8640000000000000,
    '請檢查起訖時間',
  );
  const name = text(p.name, 60);
  const bank = p.bank ?? 'classic';
  check(bank === 'classic' || bank === incidentBank, '不支援此題庫');

  for (let i = 0; i < 16; i++) {
    const code = String(randomInt(1000000)).padStart(6, '0');
    const batch = db.batch();
    batch.create(db.collection('reservedCodes').doc(code), { used: true });
    batch.create(spaces.doc(code), {
      code,
      name,
      start,
      end,
      closed: false,
      bank,
      key: bank === incidentBank ? incidentKey : key,
      owner: uid,
    });
    try {
      await batch.commit();
      return { code };
    } catch (e) {
      if (e.code !== 6) throw e;
    }
  }
  throw new Invalid('無法產生配對碼，請重試');
}
async function throttle(uid) {
  const ref = db.collection('battleAttempts').doc(uid);
  await db.runTransaction(async (t) => {
    const old = (await t.get(ref)).data();
    const minute = Math.floor(Date.now() / 60000);
    const count = old?.minute === minute ? old.count + 1 : 1;
    check(count <= 10, '嘗試次數過多，請稍後再試');
    t.set(ref, { minute, count });
  });
}
export async function handle(user, p) {
  const { uid } = user;
  const { op } = p;
  const admin =
    user.firebase.sign_in_provider === 'google.com' &&
    user.email_verified &&
    ((!!process.env.BATTLE_OWNER_EMAIL &&
      user.email?.toLowerCase() === process.env.BATTLE_OWNER_EMAIL.toLowerCase()) ||
      user.battleAdmin === true ||
      (await db.collection('battleAdmins').doc(uid).get()).exists);
  if (op === 'create' || op === 'list') {
    check(admin, '需要管理員權限');
    if (op === 'create') return create(uid, p);
    return decode(await spaces.orderBy('start', 'desc').get());
  }
  if (['join', 'resume', 'board'].includes(op)) await throttle(uid);
  const code = text(p.code, 12).normalize('NFKC').replace(/\s/g, '');
  check(/^\d{6}$/.test(code), '請輸入六位數配對碼');
  const ref = spaces.doc(code);
  const members = ref.collection('members');
  const me = members.doc(uid);
  if (['join', 'resume', 'answer'].includes(op)) {
    return db.runTransaction(async (t) => {
      const [room, record] = await t.getAll(ref, me);
      const s = room.data(),
        m = record.data(),
        now = Date.now();
      check(s && now < s.end + 7 * day, '查無開放的對戰時空');
      const bank = s.bank ?? 'classic';
      check(
        op === 'answer'
          ? (p.bank ?? 'classic') === bank
          : bank === 'classic' || p.supportedBank === bank,
        '題庫版本已更新，請重載頁面',
      );
      const info = { name: s.name, code, end: s.end, bank };
      if (op === 'join') {
        check(joinable(s, now), '尚未開放或已截止');
        const id = text(p.id, 40),
          nick = text(p.nick, 16);
        if (m) {
          check(m.id === id, '本裝置已有參賽紀錄，請使用原代號');
          return { ...info, ...m };
        }
        const unique = ref.collection('identities').doc(createHash('sha256').update(id).digest('hex'));
        check(!(await t.get(unique)).exists, '此代號已參賽，請用原裝置續玩');
        const row = {
          id,
          nick,
          joined: now,
          choices: [],
          tag: randomBytes(4).toString('hex').toUpperCase(),
        };
        t.create(unique, { uid });
        t.create(me, row);
        return { ...info, ...row };
      }
      check(m, '請先加入此場次');
      if (op === 'resume') {
        check(m.finished || now < s.end + 600000, '完賽期限已過');
        return { ...info, ...m };
      }
      const next = answer(s, m, p.index, p.choice, now);
      if (next !== m) t.set(me, next);
      return { ...info, ...next };
    });
  }
  const s = (await ref.get()).data();
  check(s, '找不到場次');
  if (op === 'board') {
    const own = (await me.get()).data();
    check(Date.now() < s.end + 7 * day && own, '榜單未開放');
    const project = ({ nick, score, duration, tag }) => ({ nick, score, duration, tag });
    const rows = await readBoard(code, async () =>
      decode(
        await members.orderBy('score', 'desc').select('nick', 'score', 'duration', 'tag').get(),
      ).map(project),
    );
    // Include a just-finished player's result even before the next refresh.
    return rank(
      own.finished && !rows.some((r) => r.tag === own.tag) ? [...rows, project(own)] : [...rows],
    );
  }
  check(admin, '需要管理員權限');
  check(['close', 'results', 'export'].includes(op));
  await audit(uid, op, code);
  if (op === 'close') {
    await ref.update({ closed: true });
    return { closed: true };
  }
  const all = decode(await members.get());
  return [...rank(all.filter((r) => r.finished)), ...all.filter((r) => !r.finished)].map((r) => ({
    ...r,
    status: r.finished
      ? '已完成'
      : Date.now() >= s.end + 600000
        ? '逾時'
        : r.choices.length
          ? '進行中'
          : '已加入',
  }));
}
export const battle = onRequest({ region, maxInstances: 6, timeoutSeconds: 30 }, async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  if (req.method !== 'POST' || !req.is('application/json')) return res.sendStatus(400);
  if (req.get('X-Battle') !== '1' || !req.body?.op) return res.sendStatus(400);
  if (req.rawBody?.length > 2048) return res.sendStatus(413);
  const guest = ['join', 'answer', 'board', 'resume'].includes(req.body.op);
  const ip = req.ip || 'unknown';
  const group = req.body.op === 'answer' ? 'answer' : guest ? 'entry' : 'admin';
  if (!allow(group + ':' + ip, group === 'answer' ? 9000 : group === 'entry' ? 2400 : 120))
    return res.status(429).json({ error: '請求過多，請稍後再試' });
  let user;
  if (guest) {
    // Hosting forwards only __session. No personal data travels in the cookie.
    const token =
      req.get('cookie')?.match(/(?:^|; *)__session=([a-f0-9]{64})(?:;|$)/)?.[1] ||
      randomBytes(32).toString('hex');
    if (!allow('guest:' + token, 45)) return res.status(429).json({ error: '操作過於頻繁，請稍後再試' });
    res.cookie('__session', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.FUNCTIONS_EMULATOR !== 'true',
      path: '/api/battle',
      maxAge: 90 * day,
    });
    user = {
      uid: createHash('sha256').update(token).digest('hex'),
      firebase: { sign_in_provider: 'guest' },
    };
  } else {
    try {
      user = await getAuth().verifyIdToken(req.get('authorization')?.split(' ')[1] || '');
    } catch {
      return res.status(401).json({ error: '請重新登入' });
    }
  }
  try {
    res.json(await handle(user, req.body));
  } catch (e) {
    if (e instanceof Invalid) return res.status(400).json({ error: e.message });
    console.error('battle error', e.code);
    res.status(500).json({ error: '伺服器忙碌，請重試' });
  }
});
export const expireSpaces = onSchedule({ region, schedule: 'every 24 hours' }, async () => {
  const now = Date.now();
  for (const d of (await spaces.where('end', '<', now - 90 * day).get()).docs)
    await db.recursiveDelete(d.ref);
  for (const q of [
    db.collection('battleAttempts').where('minute', '<', Math.floor((now - day) / 60000)),
    db.collection('battleAudit').where('at', '<', now - 90 * day),
  ]) {
    const writer = db.bulkWriter();
    for await (const doc of q.stream()) writer.delete(doc.ref);
    await writer.close();
  }
});
