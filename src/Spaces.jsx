import {incidentBank} from '../functions/banks.mjs';
import { useState, useRef } from 'react';
import { HeroSelect, Battle } from './App.jsx';
import { PracticeReport } from './components/Rewards.jsx';
import { useQuest, views } from './hooks/useQuest.js';
import { api } from './battleApi.js';
import { save, columns, cells, dateText } from './spaceExport.js';
import './spaces.css';

const params = new URLSearchParams(location.search);
const locale = ['en', 'id', 'th'].includes(params.get('lang')) ? params.get('lang') : 'zh-TW';
const words = {
  'zh-TW': [
    '加入對戰時空',
    '配對碼',
    '代號（工號，僅管理員可見）',
    '暱稱（公開於同場勇者榜）',
    '加入',
    '續玩',
    '勇者榜',
    '回首頁',
    '每人一次，加入即開始計時。截止後可再作答 10 分鐘。',
    '尚無人完賽',
    '正式分數',
    '傳送中',
    '重試',
  ],
  en: [
    'Join battle',
    'Battle code',
    'Employee ID (private)',
    'Nickname (shown on board)',
    'Join',
    'Resume',
    'Leaderboard',
    'Home',
    'One run. Timer starts on entry. Finish within 10 minutes after closing.',
    'No finishers yet',
    'Official score',
    'Sending',
    'Retry',
  ],
  th: [
    'เข้าร่วมการต่อสู้',
    'รหัสห้อง',
    'รหัสพนักงาน (ส่วนตัว)',
    'ชื่อเล่น (แสดงบนกระดาน)',
    'เข้าร่วม',
    'เล่นต่อ',
    'อันดับ',
    'หน้าแรก',
    'เล่นได้ครั้งเดียว เริ่มจับเวลาเมื่อเข้าร่วม เล่นต่อได้ 10 นาทีหลังปิด',
    'ยังไม่มีผู้เล่นจบ',
    'คะแนนจริง',
    'กำลังส่ง',
    'ลองอีกครั้ง',
  ],
  id: [
    'Gabung pertempuran',
    'Kode',
    'ID pegawai (privat)',
    'Nama panggilan (publik)',
    'Gabung',
    'Lanjut',
    'Peringkat',
    'Beranda',
    'Satu kesempatan. Waktu dimulai saat bergabung. Selesaikan dalam 10 menit setelah ditutup.',
    'Belum ada yang selesai',
    'Skor resmi',
    'Mengirim',
    'Coba lagi',
  ],
}[locale];
function useTask() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const lock = useRef(false);
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message || '連線失敗');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
export default function Spaces() {
  return location.pathname === '/admin' ? <Admin /> : <Join />;
}
function Join() {
  const [member, setMember] = useState(null),
    [board, setBoard] = useState(null);
  const [code, setCode] = useState(params.get('code') || localStorage.getItem('battleCode') || '');
  const { busy, error, run } = useTask();
  const enter = (op, data) =>
    run(async () => {
      const row = await api(op, { ...data, code, supportedBank:incidentBank });
      localStorage.setItem('battleCode', row.code);
      setMember(row);
    });
  if (member) return <Game initial={member} />;
  return (
    <main className="space-page">
      <section className="space-panel">
        <a href="/">← {words[7]}</a>
        <img className="seal" src="/icon-180.png" alt="" />
        <h1>{words[0]}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enter('join', Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <label>
            {words[1]}
            <input
              className="pair"
              required
              inputMode="numeric"
              maxLength={12}
              placeholder="000 000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setBoard(null);
              }}
            />
          </label>
          <label>
            {words[2]}
            <input name="id" required maxLength={40} autoComplete="off" />
          </label>
          <label>
            {words[3]}
            <input name="nick" required maxLength={16} autoComplete="off" />
          </label>
          <p>{words[8]}</p>
          <button disabled={busy}>{words[4]} →</button>
        </form>
        <div className="space-line">
          <button disabled={busy} onClick={() => enter('resume')}>
            {words[5]}
          </button>
          <button
            disabled={busy}
            onClick={() => run(async () => setBoard(await api('board', { code })))}
          >
            {words[6]}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {board && <Board rows={board} />}
      </section>
    </main>
  );
}
function Board({ rows }) {
  return (
    <section>
      <h2>{words[6]}</h2>
      <small>{locale==='zh-TW'?'榜單最多延遲 15 秒，重新查詢可更新。':'Results may lag by 15s. Reopen to refresh.'}</small>
      {!rows.length && words[9]}
      {rows.map((r, i) => (
        <div className="rank-line" key={i}>
          <b>#{r.rank}</b>
          <span>
            {r.nick} <small>#{r.tag}</small>
          </span>
          <strong>★ {r.score}</strong>
          <small>{r.duration / 1000}s</small>
        </div>
      ))}
    </section>
  );
}
function Game({ initial }) {
  const q = useQuest(locale,initial.bank);
  const [row, setRow] = useState(initial),
    [board, setBoard] = useState(null);
  const { busy, error, run } = useTask();
  const [pending, setPending] = useState(null);
  const deadline = new Date(row.end + 600000).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const player = { locale, nick: row.nick, dispatch: row.name + ' · ' + row.nick + ' · ⏱ ' + deadline };
  const exit = () => location.assign('/online/?lang=' + locale);
  const answer = (choice) => {
    if (q.reviewed) return q.answerQuestion(choice);
    if (q.feedback) return;
    run(async () => {
      setPending(choice);
      const result = await api('answer', { code: row.code, bank:row.bank, index: q.levelIndex, choice });
      setRow(result);
      setPending(null);
      q.answerQuestion(choice);
    });
  };
  const show = () => run(async () => setBoard(await api('board', { code: row.code })));
  if (row.finished && q.view === views.HOME)
    return (
      <main className="space-page">
        <section className="space-panel">
          <a href="/">← {words[7]}</a>
          <h1>{row.name}</h1>
          <p>
            {row.nick} #{row.tag} · {words[10]} {row.score}
          </p>
          <button onClick={show}>{words[6]}</button>
          {board && <Board rows={board} />}
          {error && <p role="alert">{error}</p>}
        </section>
      </main>
    );
  return (
    <main className="app-shell trial-shell" lang={locale}>
      <div className="phone-frame">
        {q.view === views.HOME && (
          <HeroSelect
            onSfx={q.audio.playSfx}
            onExit={exit}
            heroes={q.heroes}
            states={q.damageStates}
            player={player}
            onChoose={(id) => {
              q.chooseHero(id);
              q.restore(row.choices);
            }}
          />
        )}
        {q.view === views.BATTLE && (
          <Battle
            {...q}
            hero={q.hero}
            level={q.currentLevel}
            onExit={exit}
            showReport={q.answers.length === 10}
            onAnswer={answer}
            onContinue={() => q.continueAfterFeedback()}
            player={player}
          />
        )}
        {q.view === views.REPORT && (
          <PracticeReport
            {...q}
            onSfx={q.audio.playSfx}
            states={q.damageStates}
            locale={locale}
            onRetry={q.retryMissed}
            onReplay={show}
            replayLabel={words[6] + ' · ' + words[10] + ' ' + row.score}
            onExit={exit}
          />
        )}
        {(busy || error || board) && (
          <div className="space-overlay">
            <section className="space-panel">
              {busy && words[11]}
              {error && (
                <>
                  <p role="alert">{error}</p>
                  <button onClick={pending != null ? () => answer(pending) : show}>{words[12]}</button>
                  <a href="/">{words[7]}</a>
                </>
              )}
              {board && (
                <>
                  <button onClick={() => setBoard(null)}>×</button>
                  <p>
                    {row.nick} #{row.tag}
                  </p>
                  <Board rows={board} />
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function Admin() {
  const { busy, error, run } = useTask();
  const [rooms, setRooms] = useState(null),
    [room, setRoom] = useState(null),
    [rows, setRows] = useState([]);
  const [query, setQuery] = useState(''),
    [qr, setQr] = useState('');
  const refresh = async () => setRooms(await api('list'));
  const select = async (r) => {
    const data = await api('results', { code: r.code });
    const QR = await import('qrcode');
    setQr(await QR.toDataURL(location.origin + '/online/?code=' + r.code, { width: 240 }));
    setRoom(r);
    setRows(data);
    setQuery('');
  };
  const filter = (r) => r.id.includes(query) || r.nick.includes(query);
  const complete = rows.filter((r) => r.finished);
  const download = (format) =>
    run(async () => save(room, (await api('export', { code: room.code })).filter(filter), format));
  return (
    <main className="space-page">
      <section className="space-panel console">
        <a href="/">← 首頁</a>
        <h1>對戰時空管理</h1>
        {error && <p role="alert">{error}</p>}
        <fieldset disabled={busy}>
          {!rooms ? (
            <button
              onClick={() =>
                run(async () => {
                  await api('login');
                  await refresh();
                })
              }
            >
              使用 Google 登入
            </button>
          ) : (
            <>
              <button
                onClick={() =>
                  run(async () => {
                    await api('logout');
                    location.reload();
                  })
                }
              >
                登出
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const data = Object.fromEntries(new FormData(form));
                  run(async () => {
                    const r = {
                      name: data.name,
                      bank: data.bank,
                      start: Date.parse(data.start + ':00+08:00'),
                      end: Date.parse(data.end + ':00+08:00'),
                    };
                    const result = await api('create', r);
                    form.reset();
                    await refresh();
                    await select({ ...r, ...result });
                  });
                }}
              >
                <h2>建立時空 · 台北時間</h2>
                <label>
                  名稱
                  <input required name="name" maxLength={60} />
                </label>
                <label>題庫
                  <select name="bank" defaultValue={incidentBank}>
                    <option value={incidentBank}>事件題庫 · 2026</option>
                    <option value="classic">經典題庫</option>
                  </select>
                </label>
                <div className="space-line">
                  {['start', 'end'].map((k) => (
                    <label key={k}>
                      {k === 'start' ? '開始' : '截止'}
                      <input type="datetime-local" name={k} required />
                    </label>
                  ))}
                </div>
                <button>建立並產生配對碼</button>
              </form>
              <h2>所有場次</h2>
              {rooms.map((r) => (
                <button key={r.code} onClick={() => run(() => select(r))}>
                  {r.name} · {r.bank===incidentBank?'事件':'經典'} · {r.code} ·{' '}
                  {r.closed
                    ? '已停場'
                    : Date.now() < r.start
                      ? '未開始'
                      : Date.now() < r.end
                        ? '開放中'
                        : '已截止'}
                </button>
              ))}
              {room && (
                <>
                  <h2>
                    {room.name} · {room.code}
                  </h2>
                  <p>
                    {dateText(room.start)} — {dateText(room.end)}（台北）
                  </p>
                  <img src={qr} alt="加入場次 QR Code" width="160" />
                  <div className="space-line">
                    <button onClick={() => run(() => navigator.clipboard.writeText(room.code))}>
                      複製配對碼
                    </button>
                    <button onClick={() => run(() => select(room))}>更新成績</button>
                    {!room.closed && (
                      <button
                        onClick={() =>
                          run(async () => {
                            if (window.confirm('停止新玩家加入？原玩家仍可完賽。')) {
                              await api('close', { code: room.code });
                              setRoom({ ...room, closed: true });
                              await refresh();
                            }
                          })
                        }
                      >
                        停止加入
                      </button>
                    )}
                  </div>
                  <p>
                    參加 {rows.length} 人 · 完成 {complete.length} 人（
                    {Math.round((100 * complete.length) / (rows.length || 1))}%） · 平均{' '}
                    {complete.length
                      ? (complete.reduce((n, r) => n + r.score, 0) / complete.length).toFixed(1)
                      : '—'}{' '}
                    分
                  </p>
                  <input
                    placeholder="搜尋代號或暱稱"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <div className="space-line">
                    {['xlsx', 'csv'].map((f) => (
                      <button key={f} onClick={() => download(f)}>
                        匯出{query ? '篩選結果' : '全部'} {f.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          {columns.map((c) => (
                            <th key={c}>{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.filter(filter).map((r) => (
                          <tr key={r.id}>
                            {cells(r).map((v, i) => (
                              <td key={i}>{v}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </fieldset>
      </section>
    </main>
  );
}
