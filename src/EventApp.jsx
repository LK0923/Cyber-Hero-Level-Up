import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PracticeReport } from './components/Rewards.jsx';
import { Home, HeroSelect, Battle } from './App.jsx';
import { useQuest, views } from './hooks/useQuest.js';
import { BossGuide } from './components/BossGuide.jsx';
import { GearPanel, HeroFigure } from './components/Equipment.jsx';
import { gearCopy } from './data/gearCopy.js';
import { equipmentForRun } from './data/equipment.js';
import { practiceIds } from './data/practice.js';
import { mockLeaderboard } from './data/gameContent.js';
import { firebaseEnabled } from './services/firebaseClient.js';
import {
  eventAllowsPlay,
  getAdminRuns,
  getEventStatus,
  getLeaderboardSnapshot,
  getLocalSyncDiagnostics,
  runsToCsv,
  leaderboardToCsv,
  saveCompletedRun,
  syncPendingRuns,
  signInAdmin,
  registerAdmin,
  signOutAdmin,
  onAdminAuthStateChanged,
  clearLeaderboard,
} from './services/gameService.js';

const initialPlayer = {
  employeeId: '',
  name: '',
  nickname: '',
  locale: 'zh-TW',
  consentAccepted: false,
};

const PASS_SCORE = 70;
function formatDuration(startedAt, finishedAt = Date.now()) {
  const total = Math.max(0, Math.floor((finishedAt - startedAt) / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function EventApp() {
  const [online, setOnline] = useState(navigator.onLine);
  const [practice, setPractice] = useState(false);
  const [player, setPlayer] = useState(initialPlayer);
  const [startedAt, setStartedAt] = useState(null);
  const [eventStatus, setEventStatus] = useState(null);
  const [eventLoading, setEventLoading] = useState(true);
  const [serviceNotice, setServiceNotice] = useState('');
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [leaderboardSource, setLeaderboardSource] = useState('');
  const [saveState, setSaveState] = useState({ status: 'idle', message: '' });
  const [finishedAt, setFinishedAt] = useState(null);
  const savedRunKeyRef = useRef(null);
  const {
    view, setView, heroes, hero, levels, answers, feedback, cards, score, levelIndex, currentLevel, setLevelIndex,
    difficulty, setDifficulty, gear, audio, uiCopy, storyBeats, damageStates, chooseHero: selectHero,
    answerQuestion, continueAfterFeedback, resetRun, retryMissed, reviewed,
  } = useQuest(player.locale);

  const effectiveFinishedAt = finishedAt || Date.now();
  const duration = startedAt ? formatDuration(startedAt, effectiveFinishedAt) : '00:00';
  const canPlayEvent = eventAllowsPlay(eventStatus);

  const leaderboard = useMemo(() => {
    if (leaderboardEntries.length > 0) return leaderboardEntries;
    if (view !== views.LEADERBOARD && view !== views.RESULT) return mockLeaderboard;
    const ownResult = {
      nickname: player.nickname || (player.locale === 'en' ? 'Cyber Hero' : (player.locale === 'th' ? 'ฮีโร่ไซเบอร์' : (player.locale === 'id' ? 'Hero Siber' : '企業勇者'))),
      score,
      duration,
      hero: hero?.name || (player.locale === 'en' ? 'Unselected' : (player.locale === 'th' ? 'ยังไม่เลือก' : (player.locale === 'id' ? 'Belum memilih' : '未選擇'))),
    };
    return [...mockLeaderboard, ownResult]
      .sort((a, b) => b.score - a.score || a.duration.localeCompare(b.duration))
      .slice(0, 10)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
  }, [duration, hero?.name, leaderboardEntries, player.nickname, player.locale, score, view]);

  const refreshEventStatus = useCallback(async () => {
    setEventLoading(true);
    const status = await getEventStatus();
    setEventStatus(status);
    setEventLoading(false);
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const syncResult = await syncPendingRuns();
      const snapshot = await getLeaderboardSnapshot(10);
      setLeaderboardEntries(snapshot.entries);
      setLeaderboardSource(snapshot.source);
      if (snapshot.isFallback) {
        setServiceNotice(`Firebase 排行榜讀取失敗，暫用本機資料：${snapshot.error}`);
        return;
      }
      if (syncResult.synced > 0 || syncResult.remaining > 0) {
        setServiceNotice(`補記同步：成功 ${syncResult.synced} 筆，待補 ${syncResult.remaining} 筆`);
        return;
      }
      setServiceNotice('');
    } catch (error) {
      setServiceNotice(`排行榜讀取失敗，暫用本機資料：${error.message}`);
    }
  }, []);

  useEffect(() => {
    if (!online) return;
    refreshEventStatus();
    refreshLeaderboard();
  }, [online, refreshEventStatus, refreshLeaderboard]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    if (view !== views.RESULT || !hero || !startedAt || answers.length !== levels.length) return;
    const saveKey = `${player.employeeId}-${startedAt}-${answers.length}`;
    if (savedRunKeyRef.current === saveKey) return;
    savedRunKeyRef.current = saveKey;

    const completedAt = finishedAt || Date.now();
    setFinishedAt(completedAt);
    const savingMsg = player.locale === 'en' ? 'Saving score...' : (player.locale === 'th' ? 'กำลังบันทึกคะแนน...' : (player.locale === 'id' ? 'Menyimpan skor...' : '成績儲存中...'));
    setSaveState({ status: 'saving', message: savingMsg });

    saveCompletedRun({
      player,
      difficulty,
      hero,
      answers,
      cards,
      startedAt,
      completedAt,
      levels,
    })
      .then((result) => {
        const isPending = result.source === 'pending-sync';
        const msg = isPending
          ? (player.locale === 'en'
            ? `Score saved locally. Auto-sync pending: ${result.reasonLabel || 'remote write unavailable'}.`
            : (player.locale === 'th'
            ? `บันทึกในเครื่องแล้ว รอซิงก์: ${result.reasonLabel || 'Firebase เขียนไม่ได้ชั่วคราว'}`
            : (player.locale === 'id'
            ? `Skor tersimpan lokal. Menunggu sinkronisasi: ${result.reasonLabel || 'Firebase belum dapat ditulis'}.`
            : `成績已暫存，將自動補記。原因：${result.reasonLabel || 'Firebase 暫時無法寫入'}`)))
          : (player.locale === 'en'
            ? 'Score saved.'
            : (player.locale === 'th'
            ? 'บันทึกคะแนนแล้ว'
            : (player.locale === 'id'
            ? 'Skor tersimpan.'
            : '成績已儲存。')));
        setSaveState({
          status: isPending ? 'pending' : 'saved',
          message: msg,
        });
        refreshLeaderboard();
      })
      .catch((error) => {
        const errorMsg = player.locale === 'en' ? `Failed to save score: ${error.message}` : (player.locale === 'th' ? `บันทึกคะแนนล้มเหลว: ${error.message}` : (player.locale === 'id' ? `Gagal menyimpan skor: ${error.message}` : `成績儲存失敗：${error.message}`));
        setSaveState({ status: 'error', message: errorMsg });
      });
  }, [answers, cards, difficulty, finishedAt, hero, player, refreshLeaderboard, startedAt, view, levels]);

  function startGame(demo = false) {
    if (!demo && !canPlayEvent) return;
    setPractice(demo);
    audio.playSfx('click');
    setPlayer((current) => ({
      ...initialPlayer,
      locale: current.locale, // Keep current selected language
    }));
    resetRun();
    setStartedAt(null);
    setFinishedAt(null);
    setSaveState({ status: 'idle', message: '' });
    savedRunKeyRef.current = null;
    setView(demo ? views.HERO : views.PROFILE);
  }

  function submitProfile(event) {
    event.preventDefault();
    audio.playSfx('click');
    setView(views.HERO);
  }


  function exitDemo() {
    setPractice(false);
    resetRun();
    setView(views.HOME);
  }

  function chooseHero(heroId) {
    selectHero(heroId);
    if (practice) {
      setView(views.BATTLE);
      return;
    }
    setStartedAt(Date.now());
    setView(views.STORY);
  }

  function goNextLevel() {
    if (levelIndex + 1 >= levels.length) {
      setFinishedAt(Date.now());
      audio.playSfx(score >= PASS_SCORE ? 'victory' : 'wrong');
      setView(views.RESULT);
      return;
    }
    setLevelIndex((previous) => previous + 1);
    setView(views.BATTLE);
  }

  return (
    <main className="app-shell">
      <div className={`phone-frame ${gear.damage >= 3 && view === views.BATTLE ? 'critical-pulse-active' : ''}`}>
        {view === views.HOME && (
          <Home
            player={player}
            setPlayer={setPlayer}
            eventLoading={eventLoading}
            canPlay={online && canPlayEvent}
            online={online}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            audio={audio}
            onStart={() => startGame()}
            onDemo={() => startGame(true)}
            onAdmin={() => setView(views.ADMIN)}
            onLeaderboard={() => {
              audio.playSfx('click');
              refreshLeaderboard();
              setView(views.LEADERBOARD);
            }}
            uiCopy={uiCopy}
          />
        )}
        {view === views.PROFILE && (
          <Profile player={player} setPlayer={setPlayer} onSubmit={submitProfile} uiCopy={uiCopy} />
        )}
        {view === views.HERO && <HeroSelect onSfx={audio.playSfx} onExit={practice ? exitDemo : null} heroes={heroes} states={damageStates} onChoose={chooseHero} player={player} />}
        {view === views.STORY && (
          <Story
            storyBeats={storyBeats}
            hero={hero}
            onContinue={() => {
              audio.playSfx('boss');
              setView(views.BATTLE);
            }}
            onSfx={audio.playSfx}
            player={player}
            uiCopy={uiCopy}
          />
        )}
        {view === views.BATTLE && (
          <Battle
            hero={hero}
            level={currentLevel}
            levelIndex={levelIndex}
            difficulty={difficulty}
            score={score}
            gear={gear}
            damageStates={damageStates}
            feedback={feedback}
            audio={audio}
            onExit={practice ? exitDemo : null}
            answers={answers}
            showReport={practice && answers.length === practiceIds.length}
            onAnswer={answerQuestion}
            onContinue={() => continueAfterFeedback(practice ? null : goNextLevel)}
            player={player}
            uiCopy={uiCopy}
          />
        )}
        {view === views.REPORT && (
          <PracticeReport audio={audio} reviewed={reviewed} onSfx={audio.playSfx} gear={gear} states={damageStates} levels={levels} hero={hero} answers={answers} locale={player.locale}
            onRetry={retryMissed} onReplay={() => startGame(true)} onExit={exitDemo} />
        )}
        {view === views.RESULT && (
          <Result onSfx={audio.playSfx} gear={gear} states={damageStates}
            player={player}
            hero={hero}
            score={score}
            answers={answers}
            cards={cards}
            duration={duration}
            saveState={saveState}
            onLeaderboard={() => {
              refreshLeaderboard();
              setView(views.LEADERBOARD);
            }}
            onReplay={() => startGame()}
            uiCopy={uiCopy}
          />
        )}
        {view === views.LEADERBOARD && (
          <Leaderboard
            entries={leaderboard}
            source={leaderboardSource}
            serviceNotice={serviceNotice}
            canPlay={canPlayEvent}
            onReplay={() => startGame()}
            onBack={() => {
              audio.playSfx('click');
              setView(views.HOME);
            }}
            player={player}
            uiCopy={uiCopy}
          />
        )}
        {view === views.ADMIN && (
          <AdminPanel onBack={() => setView(views.HOME)} player={player} uiCopy={uiCopy} />
        )}
      </div>
    </main>
  );
}

function Profile({ player, setPlayer, onSubmit, uiCopy }) {
  const tConsent = uiCopy?.consent || {};
  const tForm = uiCopy?.playerForm || {};
  const tVal = uiCopy?.validation || {};

  const namePlaceholder = player.locale === 'en' ? 'John Doe' : (player.locale === 'th' ? 'สมชาย ดีใจ' : (player.locale === 'id' ? 'Budi Santoso' : '王小明'));
  const nicknamePlaceholder = player.locale === 'en' ? 'CyberKnight' : (player.locale === 'th' ? 'อัศวินไซเบอร์' : (player.locale === 'id' ? 'KsatriaSiber' : '不點連結'));

  const idValid = /^\d{4}$/.test(player.employeeId);
  const nicknameValid = player.nickname.trim().length >= 2 && player.nickname.trim().length <= 12;
  const canSubmit = player.consentAccepted && idValid && player.name.trim() && nicknameValid;

  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Step 1</span>
        <h2>{player.locale === 'en' ? 'Player Profile' : (player.locale === 'th' ? 'ข้อมูลผู้เล่น' : (player.locale === 'id' ? 'Profil Pemain' : '玩家資料'))}</h2>
      </div>
      <div className="notice-panel">
        <strong>{tConsent.title || '資料使用告知'}</strong>
        <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
          {tConsent.body || '本遊戲為內部資安宣導活動。系統會記錄您的員工編號、姓名、暱稱、遊玩紀錄與分數，僅用於統計參與度與排行榜展示，不會公開您的真實姓名與工號。'}
        </p>
        <label className="check-row">
          <input
            type="checkbox"
            checked={player.consentAccepted}
            onChange={(event) =>
              setPlayer((current) => ({
                ...current,
                consentAccepted: event.target.checked,
                consentAcceptedAt: event.target.checked ? new Date().toISOString() : undefined,
              }))
            }
          />
          <span>{tConsent.checkboxLabel || '我已了解並同意上述資料使用方式'}</span>
        </label>
      </div>

      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          {player.locale === 'en' ? 'Language' : (player.locale === 'th' ? 'ภาษา' : (player.locale === 'id' ? 'Bahasa' : '遊戲語系'))}
          <select
            value={player.locale}
            onChange={(event) =>
              setPlayer((current) => ({ ...current, locale: event.target.value }))
            }
          >
            <option value="zh-TW">繁體中文 (Traditional Chinese)</option>
            <option value="en">English</option>
            <option value="th">ไทย (Thai)</option>
            <option value="id">Bahasa Indonesia (Indonesian)</option>
          </select>
        </label>

        <label>
          {tForm.employeeIdLabel || '員工編號'}
          <div className="employee-input">
            <span>M</span>
            <input
              inputMode="numeric"
              pattern="\d{4}"
              value={player.employeeId}
              placeholder="0001"
              maxLength={4}
              onChange={(event) =>
                setPlayer((current) => ({
                  ...current,
                  employeeId: event.target.value.replace(/\D/g, '').slice(0, 4),
                }))
              }
            />
          </div>
          {player.employeeId && !idValid && <small>{tVal.employeeIdInvalid || '請輸入 4 位數字；後台會自動加上 M 前綴。'}</small>}
        </label>

        <label>
          {tForm.realNameLabel || '姓名'}
          <input
            value={player.name}
            placeholder={namePlaceholder}
            onChange={(event) =>
              setPlayer((current) => ({ ...current, name: event.target.value }))
            }
          />
        </label>

        <label>
          {tForm.nicknameLabel || '排行榜暱稱'}
          <input
            value={player.nickname}
            placeholder={nicknamePlaceholder}
            maxLength={12}
            onChange={(event) =>
              setPlayer((current) => ({ ...current, nickname: event.target.value }))
            }
          />
          {player.nickname && !nicknameValid && <small>{tVal.nicknameLength || '暱稱需 2 到 12 字。'}</small>}
        </label>

        <button className="primary-button" type="submit" disabled={!canSubmit}>
          {tForm.continueButton || '前往角色選擇'}
        </button>
      </form>
    </section>
  );
}

function Story({ storyBeats, hero, onContinue, onSfx, player, uiCopy }) {
  const tStory = uiCopy?.story || {};
  return (
    <section className="screen story-screen">
      <div className="screen-heading">
        <span>{player.locale === 'en' ? 'Story' : (player.locale === 'th' ? 'เนื้อเรื่อง' : (player.locale === 'id' ? 'Cerita' : '劇情開場'))}</span>
        <h2>{player.locale === 'en' ? `${hero.title} Attacks` : (player.locale === 'th' ? `${hero.title} โจมตี` : (player.locale === 'id' ? `${hero.title} Menyerang` : `${hero.title}出擊`))}</h2>
      </div>
      <HeroFigure hero={hero} gear={equipmentForRun([])} className="story-hero" />
      <div className="story-list">
        {storyBeats.map((beat) => (
          <p key={beat}>{beat}</p>
        ))}
      </div>
      <button
        className="primary-button"
        type="button"
        onClick={() => {
          onSfx('click');
          onContinue();
        }}
      >
        {tStory.startBattleButton || '進入第 1 關'}
      </button>
    </section>
  );
}

function Result({ onSfx, gear, states, player, hero, score, answers, cards, duration, saveState, onLeaderboard, onReplay, uiCopy }) {
  const correctCount = answers.filter((answer) => answer.correct).length;
  const passed = score >= PASS_SCORE;

  const tResult = uiCopy?.result || {};
  const tLeaderboard = uiCopy?.leaderboard || {};
  const heroLabel = player.locale === 'en'
    ? 'Hero'
    : (player.locale === 'th'
    ? 'ฮีโร่'
    : (player.locale === 'id'
    ? 'Hero'
    : '角色'));

  const resultTitle = passed
    ? (tResult.perfect && correctCount === 10 ? tResult.perfect.replace('{nickname}', player.nickname) : (tResult.pass ? tResult.pass.replace('{nickname}', player.nickname) : `${player.nickname} 挑戰成功`))
    : `${player.nickname} ${player.locale === 'en' ? 'Challenge Failed' : (player.locale === 'th' ? 'ภารกิจล้มเหลว' : (player.locale === 'id' ? 'Tantangan Gagal' : '挑戰失敗'))}`;

  const resultMessage = passed
    ? (tResult.passMessage || '資安防線升級成功，今天的企業世界又更安全了一點。')
    : (tResult.failMessage || '分數未達 70 分，這次先回訓練場補強觀念，再挑戰一次就會更穩。');

  return (
    <section className={`screen result-screen ${passed ? 'is-pass' : 'is-fail'}`}>
      <div className="screen-heading">
        <div className="guide-row">
          <span>{passed ? (player.locale === 'en' ? 'Mission Cleared' : (player.locale === 'th' ? 'ภารกิจสำเร็จ' : (player.locale === 'id' ? 'Misi Selesai' : '任務完成'))) : (player.locale === 'en' ? 'Mission Failed' : (player.locale === 'th' ? 'ภารกิจไม่สำเร็จ' : (player.locale === 'id' ? 'Misi Gagal' : '任務未完成')))}</span>
          <BossGuide locale={player.locale} hero={hero} gear={gear} onSfx={onSfx} />
        </div>
        <h2>{resultTitle}</h2>
      </div>
      <HeroFigure hero={hero} gear={gear} victory={passed} className="result-hero" />
      <p className="result-wear">{gearCopy(player.locale).damage} {gear.damage}/4 · {states[gear.damage].label}</p>
      <GearPanel onSfx={onSfx} gear={gear} hero={hero} states={states} locale={player.locale} remaining={0} />
      <div className="result-grid">
        <span>{heroLabel}</span><strong>{hero.name}</strong>
        <span>{tLeaderboard.score || '分數'}</span><strong>{score}</strong>
        <span>{player.locale === 'en' ? 'Correct' : (player.locale === 'th' ? 'ตอบถูก' : (player.locale === 'id' ? 'Benar' : '答對'))}</span><strong>{correctCount} / 10</strong>
        <span>{tLeaderboard.time || '通關時間'}</span><strong>{duration}</strong>
        <span>{player.locale === 'en' ? 'Cards' : (player.locale === 'th' ? 'การ์ดทักษะ' : (player.locale === 'id' ? 'Kartu' : '技能卡'))}</span><strong>{cards.length} {player.locale === 'en' ? '' : (player.locale === 'th' ? 'ใบ' : (player.locale === 'id' ? '' : '張'))}</strong>
      </div>
      {saveState.message && (
        <p className={`save-state save-${saveState.status}`}>{saveState.message}</p>
      )}
      <p className="encourage">{resultMessage}</p>
      <div className="button-row">
        <button className="primary-button" type="button" onClick={onLeaderboard}>
          {tResult.leaderboardButton || '勇者榜'}
        </button>
        <button className="ghost-button" type="button" onClick={onReplay}>
          {tResult.playAgainButton || '再玩一次'}
        </button>
      </div>
    </section>
  );
}

function Leaderboard({ entries, source, serviceNotice, canPlay, onReplay, onBack, player, uiCopy }) {
  const tLeaderboard = uiCopy?.leaderboard || {};
  const tResult = uiCopy?.result || {};
  const backLabel = tLeaderboard.backButton || (player.locale === 'en'
    ? 'Back Home'
    : (player.locale === 'th'
    ? 'กลับหน้าแรก'
    : (player.locale === 'id'
    ? 'Kembali ke Beranda'
    : '返回首頁')));

  return (
    <section className="screen scroll-screen leaderboard-screen">
      <div className="screen-heading">
        <span>Top 10</span>
        <h2>{tLeaderboard.title || '企業勇者排行榜'}</h2>
      </div>
      {(source === 'local-fallback' || serviceNotice) && (
        <p className="tiny-copy">
          {source === 'local-fallback'
            ? '目前顯示本機暫存榜，Firebase 正式榜讀取恢復後會自動更新。'
            : serviceNotice}
        </p>
      )}
      <div className="leaderboard-list">
        {entries.map((entry) => {
          const isFemale = entry.hero === '女勇者' || entry.hero === '資安結界魔法師' || entry.hero === 'Cybersecurity Barrier Mage' || entry.hero === 'จอมเวทบาเรียไซเบอร์' || entry.hero === 'Penyihir Pelindung Siber' || entry.hero === 'Cyber Mage' || entry.characterType === 'female';
          const localizedHeroName = player.locale === 'en'
            ? (isFemale ? 'Cyber Mage' : 'Cyber Warrior')
            : (player.locale === 'th'
            ? (isFemale ? 'จอมเวทไซเบอร์' : 'นักรบไซเบอร์')
            : (player.locale === 'id'
            ? (isFemale ? 'Penyihir Siber' : 'Prajurit Siber')
            : (isFemale ? '女勇者' : '男勇者')));
          return (
            <div className="leaderboard-row" key={`${entry.rank}-${entry.nickname}`}>
              <strong>#{entry.rank}</strong>
              <span>{entry.nickname}</span>
              <span>{entry.score} {player.locale === 'en' ? 'pts' : (player.locale === 'th' ? 'คะแนน' : (player.locale === 'id' ? 'poin' : '分'))}</span>
              <span>{entry.duration}</span>
              <small>{localizedHeroName}</small>
            </div>
          );
        })}
      </div>
      <div className="button-row">
        <button className="primary-button" type="button" disabled={!canPlay} onClick={onReplay}>
          {tResult.playAgainButton || '再挑戰一次'}
        </button>
        <button className="ghost-button" type="button" onClick={onBack}>
          {backLabel}
        </button>
      </div>
    </section>
  );
}

function AdminPanel({ onBack }) {
  const [adminUser, setAdminUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [runs, setRuns] = useState([]);
  const [diagnostics, setDiagnostics] = useState({
    leaderboardSource: '',
    leaderboardCount: 0,
    localRunsCount: 0,
    localLeaderboardCount: 0,
    pendingCount: 0,
    latestPendingReason: '',
    latestPendingError: '',
    latestPendingAttempts: 0,
  });
  const [status, setStatus] = useState('尚未讀取');

  const isEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

  useEffect(() => {
    const unsubscribePromise = onAdminAuthStateChanged((user) => {
      setAdminUser(user);
      setAuthLoading(false);
      if (user) {
        setErrorMessage('');
      }
    });

    return () => {
      unsubscribePromise.then((unsubscribe) => unsubscribe());
    };
  }, []);

  const loadRuns = useCallback(async () => {
    if (firebaseEnabled && !adminUser) return;
    setStatus('讀取中...');
    try {
      const loadedRuns = await getAdminRuns();
      const localDiagnostics = getLocalSyncDiagnostics();
      let leaderboardSnapshot = {
        entries: [],
        source: firebaseEnabled ? 'firebase-unreadable' : 'local',
      };
      try {
        leaderboardSnapshot = await getLeaderboardSnapshot(500, { allowLocalFallback: false });
      } catch (leaderboardError) {
        leaderboardSnapshot = {
          entries: [],
          source: 'firebase-error',
          error: leaderboardError.message,
        };
      }
      setRuns(loadedRuns);
      setDiagnostics({
        ...localDiagnostics,
        leaderboardSource: leaderboardSnapshot.source,
        leaderboardCount: leaderboardSnapshot.entries.length,
        leaderboardError: leaderboardSnapshot.error || '',
      });
      setStatus(`已讀取 ${loadedRuns.length} 筆紀錄`);
    } catch (error) {
      setStatus(`讀取失敗：${error.message}`);
    }
  }, [adminUser]);

  useEffect(() => {
    if (adminUser || !firebaseEnabled) {
      loadRuns();
    }
  }, [adminUser, loadRuns]);

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatus('登入中...');
    try {
      await signInAdmin(email, password);
    } catch (error) {
      setErrorMessage(`登入失敗: ${error.message}`);
      setStatus('登入失敗');
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatus('註冊中...');
    try {
      await registerAdmin(email, password);
      setStatus('註冊並登入成功');
    } catch (error) {
      setErrorMessage(`註冊失敗: ${error.message}`);
      setStatus('註冊失敗');
    }
  }

  async function handleLogout() {
    setStatus('登出中...');
    try {
      await signOutAdmin();
      setRuns([]);
      setStatus('已登出');
    } catch (error) {
      setErrorMessage(`登出失敗: ${error.message}`);
    }
  }

  function downloadCsv() {
    const csv = runsToCsv(runs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cyber-hero-runs-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function downloadLeaderboardCsv() {
    setStatus('正在產生排行榜 CSV...');
    try {
      const snapshot = await getLeaderboardSnapshot(500);
      const entries = snapshot.entries;
      if (entries.length === 0) {
        setStatus('排行榜無資料');
        return;
      }
      const csv = leaderboardToCsv(entries);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `cyber-hero-leaderboard-${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setStatus(snapshot.isFallback ? '排行榜 CSV 匯出成功（本機暫存榜）' : '排行榜 CSV 匯出成功');
    } catch (error) {
      setStatus(`匯出失敗：${error.message}`);
    }
  }

  async function handleClearLeaderboard() {
    const confirmed1 = window.confirm('⚠️ 警告：這將會清除「所有玩家遊玩紀錄」與「排行榜數據」！此操作無法復原。是否確定？');
    if (!confirmed1) return;

    const userInput = window.prompt('🚨 再次確認：您真的要刪除所有數據嗎？請輸入「CLEAR」以確認清除：');
    if (userInput !== 'CLEAR') {
      setStatus('取消清除操作');
      return;
    }

    setStatus('正在清除數據...');
    try {
      await clearLeaderboard();
      setRuns([]);
      setStatus('已成功清除所有數據');
    } catch (error) {
      setStatus(`清除失敗：${error.message}`);
    }
  }

  const totalPlayers = new Set(runs.map((run) => run.employeeNo)).size;
  const averageScore = runs.length
    ? Math.round(runs.reduce((sum, run) => sum + Number(run.score || 0), 0) / runs.length)
    : 0;

  if (authLoading) {
    return (
      <section className="screen scroll-screen">
        <div className="screen-heading">
          <span>Admin</span>
          <h2>載入中...</h2>
        </div>
      </section>
    );
  }

  if (firebaseEnabled && !adminUser) {
    return (
      <section className="screen scroll-screen">
        <div className="screen-heading">
          <span>Admin</span>
          <h2>管理登入</h2>
        </div>

        {isEmulator && (
          <div style={{
            background: 'rgba(255, 216, 77, 0.12)',
            border: '1px solid rgba(255, 216, 77, 0.35)',
            borderRadius: '12px',
            padding: '12px 14px',
            fontSize: '0.85rem',
            color: '#ffd84d',
            lineHeight: '1.45',
            marginBottom: '10px'
          }}>
            <strong>本地模擬器模式已開啟</strong>
            <p style={{ margin: '4px 0 0' }}>您可以直接輸入信箱與密碼，點選「註冊模擬器帳號」來初始化本地管理者權限文檔。</p>
          </div>
        )}

        <form className="form-stack" onSubmit={handleLogin}>
          <label>
            電子信箱 / Email
            <input
              type="email"
              required
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            密碼 / Password
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {errorMessage && (
            <p style={{ color: '#ff6b4a', fontSize: '0.85rem', fontWeight: 'bold', margin: '4px 0' }}>
              {errorMessage}
            </p>
          )}

          <div className="button-row" style={{ display: 'grid', gridTemplateColumns: isEmulator ? '1fr 1fr' : '1fr', gap: '8px' }}>
            <button className="primary-button" type="submit">
              管理者登入
            </button>
            {isEmulator && (
              <button className="ghost-button" type="button" onClick={handleRegister}>
                註冊模擬器帳號
              </button>
            )}
          </div>
        </form>

        <button className="ghost-button" type="button" onClick={onBack} style={{ marginTop: '16px' }}>
          回首頁
        </button>
      </section>
    );
  }

  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Admin ({adminUser?.email || 'Mock'})</span>
        <h2>管理匯出</h2>
      </div>
      <div className="admin-grid">
        <div><span>遊玩次數</span><strong>{runs.length}</strong></div>
        <div><span>參與人數</span><strong>{totalPlayers}</strong></div>
        <div><span>平均分數</span><strong>{averageScore}</strong></div>
        <div><span>排行榜筆數</span><strong>{diagnostics.leaderboardCount}</strong></div>
        <div><span>待補記</span><strong>{diagnostics.pendingCount}</strong></div>
        <div><span>資料來源</span><strong>{diagnostics.leaderboardSource || '未讀取'}</strong></div>
      </div>
      {(diagnostics.pendingCount > 0 || diagnostics.leaderboardError || (diagnostics.leaderboardCount > 0 && runs.length === 0)) && (
        <p className="tiny-copy">
          {diagnostics.leaderboardCount > 0 && runs.length === 0
            ? '注意：排行榜有資料但後台遊玩紀錄為 0，請確認是否正在看本機暫存榜、不同 Firebase 專案，或歷史資料只搬了 leaderboard。'
            : ''}
          {diagnostics.pendingCount > 0
            ? ` 待補記 ${diagnostics.pendingCount} 筆；最近原因：${diagnostics.latestPendingReason || 'Firebase 暫時無法寫入'}；嘗試 ${diagnostics.latestPendingAttempts} 次。`
            : ''}
          {diagnostics.leaderboardError ? ` 排行榜診斷錯誤：${diagnostics.leaderboardError}` : ''}
        </p>
      )}
      <p className="tiny-copy">{status}</p>
      <div className="button-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <button className="primary-button" type="button" onClick={downloadCsv} disabled={runs.length === 0}>
          匯出紀錄 CSV
        </button>
        <button className="primary-button" type="button" onClick={downloadLeaderboardCsv}>
          匯出排行 CSV
        </button>
      </div>
      <div className="button-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
        <button className="ghost-button" type="button" onClick={loadRuns}>
          重新讀取
        </button>
        <button className="ghost-button danger-button" type="button" onClick={handleClearLeaderboard}>
          清除所有數據
        </button>
      </div>
      <div className="admin-run-list">
        {runs.slice(0, 20).map((run) => (
          <div className="admin-run-row" key={run.runId}>
            <strong>{run.nickname}</strong>
            <span>{run.employeeNo}</span>
            <span>{run.score} 分</span>
            <small>{run.completedAt}</small>
          </div>
        ))}
      </div>
      <div className="button-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '16px' }}>
        {firebaseEnabled && (
          <button className="ghost-button" type="button" onClick={handleLogout}>
            登出管理者
          </button>
        )}
        <button className="ghost-button" type="button" onClick={onBack}>
          回首頁
        </button>
      </div>
    </section>
  );
}

export default EventApp;
