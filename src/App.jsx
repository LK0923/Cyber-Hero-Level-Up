import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGameContent, mockLeaderboard } from './data/gameContent.js';
import { firebaseEnabled } from './services/firebaseClient.js';
import { useGameAudio } from './hooks/useGameAudio.js';
import {
  eventAllowsPlay,
  getAdminRuns,
  getEventStatus,
  getTopLeaderboard,
  runsToCsv,
  saveCompletedRun,
  signInAdmin,
  registerAdmin,
  signOutAdmin,
  onAdminAuthStateChanged,
} from './services/gameService.js';

const PhaserBattle = lazy(() => import('./components/PhaserBattle.jsx'));

const views = {
  HOME: 'home',
  PROFILE: 'profile',
  HERO: 'hero',
  STORY: 'story',
  BATTLE: 'battle',
  CARD: 'card',
  RESULT: 'result',
  LEADERBOARD: 'leaderboard',
  ADMIN: 'admin',
};

const initialPlayer = {
  employeeId: '',
  name: '',
  nickname: '',
  locale: 'zh-Hant',
  consentAccepted: false,
};

const PASS_SCORE = 70;

const damageStates = [
  { stage: 0, label: '完整裝備', visual: '正式乾淨圖', detail: '0 題答錯，裝備狀態良好。' },
  { stage: 1, label: '輕微髒污', visual: '髒污圖層', detail: '1 到 2 題答錯，披風沾到可疑封包。' },
  { stage: 2, label: '武器裂痕', visual: '髒污 + 裂痕', detail: '3 到 4 題答錯，武器需要補丁修復。' },
  { stage: 3, label: '裝備破損', visual: '裂痕 + 焦黑', detail: '5 到 6 題答錯，盔甲防線明顯受損。' },
  { stage: 4, label: '冒煙狼狽', visual: '煙霧 + 失敗圖', detail: '7 題以上答錯，裝備進入緊急修復狀態。' },
];

function formatDuration(startedAt, finishedAt = Date.now()) {
  const total = Math.max(0, Math.floor((finishedAt - startedAt) / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function getDamageStage(wrongCount) {
  if (wrongCount <= 0) return 0;
  if (wrongCount <= 2) return 1;
  if (wrongCount <= 4) return 2;
  if (wrongCount <= 6) return 3;
  return 4;
}

function App() {
  const [view, setView] = useState(views.HOME);
  const [player, setPlayer] = useState(initialPlayer);
  const [selectedHero, setSelectedHero] = useState(null);
  const [levelIndex, setLevelIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [cards, setCards] = useState([]);
  const [startedAt, setStartedAt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [lastBattleResult, setLastBattleResult] = useState(null);
  const [eventStatus, setEventStatus] = useState(null);
  const [eventLoading, setEventLoading] = useState(true);
  const [, setServiceNotice] = useState('');
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [saveState, setSaveState] = useState({ status: 'idle', message: '' });
  const [finishedAt, setFinishedAt] = useState(null);
  const savedRunKeyRef = useRef(null);
  const audio = useGameAudio();

  const gameContent = useMemo(() => getGameContent(player.locale), [player.locale]);
  const { heroes, levels, storyBeats, uiCopy } = gameContent;

  const hero = selectedHero ? heroes[selectedHero] : null;
  const currentLevel = levels[levelIndex];
  const score = answers.filter((answer) => answer.correct).length * 10;
  const wrongCount = answers.filter((answer) => !answer.correct).length;
  const damageStage = getDamageStage(wrongCount);
  const damageState = damageStates[damageStage];
  const effectiveFinishedAt = finishedAt || Date.now();
  const duration = startedAt ? formatDuration(startedAt, effectiveFinishedAt) : '00:00';
  const canPlayEvent = eventAllowsPlay(eventStatus);

  const leaderboard = useMemo(() => {
    if (leaderboardEntries.length > 0) return leaderboardEntries;
    if (view !== views.LEADERBOARD && view !== views.RESULT) return mockLeaderboard;
    const ownResult = {
      nickname: player.nickname || '企業勇者',
      score,
      duration,
      hero: hero?.name || '未選擇',
    };
    return [...mockLeaderboard, ownResult]
      .sort((a, b) => b.score - a.score || a.duration.localeCompare(b.duration))
      .slice(0, 10)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
  }, [duration, hero?.name, leaderboardEntries, player.nickname, score, view]);

  const refreshEventStatus = useCallback(async () => {
    setEventLoading(true);
    const status = await getEventStatus();
    setEventStatus(status);
    setEventLoading(false);
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const entries = await getTopLeaderboard(10);
      setLeaderboardEntries(entries);
    } catch (error) {
      setServiceNotice(`排行榜讀取失敗，暫用本機資料：${error.message}`);
    }
  }, []);

  useEffect(() => {
    refreshEventStatus();
    refreshLeaderboard();
  }, [refreshEventStatus, refreshLeaderboard]);

  useEffect(() => {
    if (view !== views.RESULT || !hero || !startedAt || answers.length !== levels.length) return;
    const saveKey = `${player.employeeId}-${startedAt}-${answers.length}`;
    if (savedRunKeyRef.current === saveKey) return;
    savedRunKeyRef.current = saveKey;

    const completedAt = finishedAt || Date.now();
    setFinishedAt(completedAt);
    setSaveState({ status: 'saving', message: '成績儲存中...' });

    saveCompletedRun({
      player,
      hero,
      answers,
      cards,
      startedAt,
      completedAt,
      levels,
    })
      .then((result) => {
        let msg = '成績已儲存在本機測試資料。';
        if (result.source === 'firebase') {
          msg = '成績已寫入 Firebase。';
        } else if (result.source === 'local-fallback') {
          msg = 'Firebase 連線失敗，成績已自動儲存於本機。';
        }
        setSaveState({
          status: 'saved',
          message: msg,
        });
        refreshLeaderboard();
      })
      .catch((error) => {
        setSaveState({ status: 'error', message: `成績儲存失敗：${error.message}` });
      });
  }, [answers, cards, finishedAt, hero, player, refreshLeaderboard, startedAt, view, levels]);

  function startGame() {
    if (!canPlayEvent) return;
    audio.playSfx('click');
    setPlayer((current) => ({
      ...initialPlayer,
      locale: current.locale, // Keep current selected language
    }));
    setSelectedHero(null);
    setLevelIndex(0);
    setAnswers([]);
    setCards([]);
    setFeedback(null);
    setLastBattleResult(null);
    setStartedAt(null);
    setFinishedAt(null);
    setSaveState({ status: 'idle', message: '' });
    savedRunKeyRef.current = null;
    setView(views.PROFILE);
  }

  function submitProfile(event) {
    event.preventDefault();
    audio.playSfx('click');
    setView(views.HERO);
  }

  function chooseHero(heroId) {
    audio.playSfx('click');
    setSelectedHero(heroId);
    setStartedAt(Date.now());
    setView(views.STORY);
  }

  function answerQuestion(optionIndex) {
    if (feedback) return;
    const correct = optionIndex === currentLevel.answerIndex;
    const result = {
      levelId: currentLevel.id,
      correct,
      selected: optionIndex,
      answeredAt: new Date().toISOString(),
    };
    setAnswers((previous) => [...previous, result]);
    setFeedback({ correct, level: currentLevel });
    setLastBattleResult(correct ? 'correct' : 'wrong');
    audio.playSfx(correct ? 'correct' : currentLevel.isFinalBoss ? 'boss' : 'wrong');
    if (correct) {
      setCards((previous) => [...previous, currentLevel.card]);
    }
  }

  function continueAfterFeedback() {
    const shouldShowCard = feedback?.correct;
    audio.playSfx(shouldShowCard ? 'card' : 'click');
    setFeedback(null);
    setLastBattleResult(null);

    if (shouldShowCard) {
      setView(views.CARD);
      return;
    }
    goNextLevel();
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
      <div className={`phone-frame ${damageStage >= 3 && view === views.BATTLE ? 'critical-pulse-active' : ''}`}>
        {view === views.HOME && (
          <Home
            player={player}
            setPlayer={setPlayer}
            eventLoading={eventLoading}
            canPlay={canPlayEvent}
            onStart={startGame}
            uiCopy={uiCopy}
          />
        )}
        {view === views.PROFILE && (
          <Profile player={player} setPlayer={setPlayer} onSubmit={submitProfile} uiCopy={uiCopy} />
        )}
        {view === views.HERO && <HeroSelect heroes={heroes} onChoose={chooseHero} player={player} />}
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
            score={score}
            damageStage={damageStage}
            damageState={damageState}
            wrongCount={wrongCount}
            feedback={feedback}
            lastBattleResult={lastBattleResult}
            audio={audio}
            onAnswer={answerQuestion}
            onContinue={continueAfterFeedback}
            player={player}
            uiCopy={uiCopy}
          />
        )}
        {view === views.CARD && (
          <CardReveal
            hero={hero}
            card={cards[cards.length - 1]}
            onContinue={goNextLevel}
            player={player}
            uiCopy={uiCopy}
          />
        )}
        {view === views.RESULT && (
          <Result
            player={player}
            hero={hero}
            score={score}
            answers={answers}
            cards={cards}
            duration={duration}
            saveState={saveState}
            onLeaderboard={() => setView(views.LEADERBOARD)}
            onReplay={startGame}
            uiCopy={uiCopy}
          />
        )}
        {view === views.LEADERBOARD && (
          <Leaderboard
            entries={leaderboard}
            canPlay={canPlayEvent}
            onReplay={startGame}
            onAdmin={() => setView(views.ADMIN)}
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

function Home({ player, setPlayer, eventLoading, canPlay, onStart, uiCopy }) {
  const t = uiCopy?.home || {};
  return (
    <section className="screen home-screen">
      <div className="home-key-art" role="img" aria-label="Cyber Hero - Level Up" />
      <div className="home-lang-select" style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10 }}>
        <select
          value={player.locale}
          onChange={(event) =>
            setPlayer((current) => ({ ...current, locale: event.target.value }))
          }
          style={{
            padding: '6px 10px',
            borderRadius: '12px',
            background: 'rgba(16, 22, 47, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            color: '#ffd84d',
            fontSize: '0.85rem',
            fontWeight: 'bold',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="zh-TW">繁中</option>
          <option value="en">EN</option>
          <option value="th">TH</option>
          <option value="id">ID</option>
        </select>
      </div>
      <button className="home-start-button" type="button" disabled={!canPlay || eventLoading} onClick={onStart}>
        {canPlay ? (t.startButton || '開始任務') : (player.locale === 'en' ? 'Preparing...' : (player.locale === 'th' ? 'กำลังเตรียมการ' : (player.locale === 'id' ? 'Menyiapkan...' : '準備中')))}
      </button>
    </section>
  );
}

function CroppedAsset({ source, cropClass, label, className = '' }) {
  return (
    <div
      className={`cropped-asset ${cropClass} ${className}`}
      role="img"
      aria-label={label}
      style={{ '--asset-image': `url(${source})` }}
    />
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
          {tConsent.body || '本活動會記錄員工編號、姓名與答題成績作為資安培訓參與度統計與排行榜計算。所有資料僅限內部使用，並於活動結束後 30 天內刪除。'}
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

function HeroSelect({ heroes, onChoose, player }) {
  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Step 2</span>
        <h2>{player.locale === 'en' ? 'Choose Cyber Hero' : (player.locale === 'th' ? 'เลือกฮีโร่ไซเบอร์' : (player.locale === 'id' ? 'Pilih Hero Siber' : '選擇企業勇者'))}</h2>
      </div>
      <div className="hero-grid">
        {Object.values(heroes).map((hero) => (
          <article className="hero-card" key={hero.id}>
            <CroppedAsset
              source={hero.art}
              cropClass={hero.cropClass}
              label={hero.name}
              className="hero-card-art"
            />
            <h3>{hero.name}</h3>
            <span className="status-pill">{hero.title}</span>
            <p>{hero.style}</p>
            <p className="tiny-copy weapon-line">
              <strong>{player.locale === 'en' ? 'Weapon: ' : (player.locale === 'th' ? 'อาวุธ: ' : (player.locale === 'id' ? 'Senjata: ' : '裝備：'))}</strong>
              {hero.weapon}
            </p>
            <button type="button" onClick={() => onChoose(hero.id)}>
              {player.locale === 'en' ? `Choose ${hero.name}` : (player.locale === 'th' ? `เลือก ${hero.name}` : (player.locale === 'id' ? `Pilih ${hero.name}` : `選擇${hero.name}`))}
            </button>
          </article>
        ))}
      </div>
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
      <CroppedAsset
        source={hero.art}
        cropClass="asset-contain"
        label={hero.name}
        className="story-hero"
      />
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

function Battle({
  hero,
  level,
  levelIndex,
  score,
  damageStage,
  damageState,
  wrongCount,
  feedback,
  lastBattleResult,
  audio,
  onAnswer,
  onContinue,
  player,
  uiCopy,
}) {
  const isFinalBoss = level.isFinalBoss;
  const tBattle = uiCopy?.battle || {};

  return (
    <section className={`screen battle-screen ${isFinalBoss ? 'final-boss-screen' : ''}`}>
      <div className="hud">
        <span>{tBattle.stageLabel ? tBattle.stageLabel.replace('{stage}', levelIndex + 1) : `${levelIndex + 1}/10`}</span>
        <span>{score} {tBattle.scoreLabel || '分'}</span>
        <span>{player.locale === 'en' ? 'Damage' : (player.locale === 'th' ? 'ชำรุด' : (player.locale === 'id' ? 'Kerusakan' : '破損'))} {damageStage}/4</span>
      </div>
      {isFinalBoss && (
        <div className="final-boss-banner">
          <strong>FINAL BOSS</strong>
          <span>{player.locale === 'en' ? 'Dark Ransom Legion Core Revealed' : (player.locale === 'th' ? 'แกนกลางของกองทัพแรนซัมแวร์ทมิฬปรากฏตัว' : (player.locale === 'id' ? 'Inti Pasukan Tebusan Kegelapan Muncul' : '暗黑勒索軍團核心現身'))}</span>
        </div>
      )}
      <Suspense fallback={<BattleLoading hero={hero} level={level} damageStage={damageStage} lastResult={lastBattleResult} player={player} />}>
        <PhaserBattle
          hero={hero}
          level={level}
          lastResult={lastBattleResult}
          damageStage={damageStage}
        />
      </Suspense>
      <div className="battle-damage-panels" aria-hidden="true">
        <DamageMeter damageStage={damageStage} damageState={damageState} wrongCount={wrongCount} player={player} />
        <DamagePortrait hero={hero} damageStage={damageStage} damageState={damageState} player={player} />
      </div>
      <div className="boss-dialog">
        <strong>{level.boss}</strong>
        <span>{level.bossLine}</span>
      </div>
      {!feedback && (
        <div className="question-panel">
          <p>{level.question}</p>
          <div className="answer-grid">
            {level.options.map((option, index) => (
              <button
                key={option}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => onAnswer(index)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}
      {feedback && (
        <div className={`feedback ${feedback.correct ? 'is-correct' : 'is-wrong'}`}>
          <strong>{feedback.correct ? (tBattle.correctResult || '答對！取得技能卡') : (tBattle.wrongResult || '答錯！Boss 反擊')}</strong>
          <p>{feedback.level.explanation}</p>
          <button type="button" onClick={onContinue}>
            {feedback.correct ? (tBattle.showCardButton || '查看技能卡') : (tBattle.nextStageButton || '前往下一關')}
          </button>
        </div>
      )}
      <AudioControls audio={audio} compact player={player} />
    </section>
  );
}

function BattleLoading({ hero, level, damageStage, lastResult, player }) {
  return (
    <div className={`battle-canvas battle-loading battle-damage-${damageStage}`}>
      <div className="battle-fallback" aria-hidden="true">
        <div className="battle-aura hero-aura" />
        <div className="battle-aura boss-aura" />
        <div
          className={`battle-sprite battle-cropped-sprite hero-sprite ${hero.cropClass}`}
          style={{ '--asset-image': `url(${hero.damageArts?.[damageStage] || hero.art})` }}
        >
          <span className="battle-hero-damage-overlay" aria-hidden="true" />
          <span className="battle-hero-smoke" aria-hidden="true" />
        </div>
        <div
          className={`battle-sprite battle-cropped-sprite boss-sprite ${level.cropClass || ''}`}
          style={{ '--asset-image': `url(${level.art})` }}
        />
        <span className="battle-stage-label">
          {player.locale === 'en' ? `Stage ${level.id}` : (player.locale === 'th' ? `ด่านที่ ${level.id}` : (player.locale === 'id' ? `Level ${level.id}` : `第 ${level.id} 關`))}
        </span>
        <span className="battle-status-label">
          {lastResult 
            ? (player.locale === 'en' ? 'Loading performance...' : (player.locale === 'th' ? 'กำลังโหลดการแสดงผล...' : (player.locale === 'id' ? 'Memuat visual...' : '戰鬥演出載入中...')))
            : (player.locale === 'en' ? 'Loading battle scene...' : (player.locale === 'th' ? 'กำลังโหลดฉากต่อสู้...' : (player.locale === 'id' ? 'Memuat adegan pertempuran...' : '戰鬥場景載入中...')))}
        </span>
      </div>
    </div>
  );
}

function DamagePortrait({ hero, damageStage, damageState, player }) {
  const damageArt = hero.damageArts?.[damageStage] || (damageStage >= 4 ? hero.failureArt : hero.art);
  const localizedLabel = player.locale === 'en'
    ? (damageStage === 0 ? 'Intact' : (damageStage <= 2 ? 'Light Damage' : (damageStage <= 4 ? 'Moderate Damage' : (damageStage <= 6 ? 'Severe Damage' : 'Smoking'))))
    : (player.locale === 'th'
    ? (damageStage === 0 ? 'สมบูรณ์' : (damageStage <= 2 ? 'เสียหายเล็กน้อย' : (damageStage <= 4 ? 'เสียหายปานกลาง' : (damageStage <= 6 ? 'เสียหายหนัก' : 'ควันขึ้น'))))
    : (player.locale === 'id'
    ? (damageStage === 0 ? 'Utuh' : (damageStage <= 2 ? 'Rusak Ringan' : (damageStage <= 4 ? 'Rusak Sedang' : (damageStage <= 6 ? 'Rusak Berat' : 'Berasap'))))
    : damageState.label));

  return (
    <div className={`damage-portrait damage-portrait-${damageStage}`}>
      <div
        className={`damage-portrait-art ${hero.cropClass}`}
        role="img"
        aria-label={`${hero.name}${localizedLabel}`}
        style={{ '--asset-image': `url(${damageArt})` }}
      />
      <div className="damage-cracks" aria-hidden="true" />
      <div className="damage-smoke" aria-hidden="true" />
      <div className="damage-caption">
        <strong>{localizedLabel}</strong>
        <span>{damageState.visual} · {damageStage}/4</span>
      </div>
    </div>
  );
}

function AudioControls({ audio, compact = false, player }) {
  return (
    <div className={`audio-controls ${compact ? 'is-compact' : ''}`}>
      <label>
        <input
          type="checkbox"
          checked={audio.audioEnabled}
          onChange={(event) => audio.setAudioEnabled(event.target.checked)}
        />
        {player.locale === 'en' ? 'SFX' : (player.locale === 'th' ? 'เอฟเฟกต์' : (player.locale === 'id' ? 'Efek Suara' : '音效'))}
      </label>
      <label>
        <input
          type="checkbox"
          checked={audio.musicEnabled}
          disabled={!audio.audioEnabled}
          onChange={(event) => audio.setMusicEnabled(event.target.checked)}
        />
        BGM
      </label>
    </div>
  );
}

function DamageMeter({ damageStage, damageState, wrongCount, player }) {
  const localizedLabel = player.locale === 'en'
    ? (damageStage === 0 ? 'Intact' : (damageStage <= 2 ? 'Light Damage' : (damageStage <= 4 ? 'Moderate Damage' : (damageStage <= 6 ? 'Severe Damage' : 'Smoking'))))
    : (player.locale === 'th'
    ? (damageStage === 0 ? 'สมบูรณ์' : (damageStage <= 2 ? 'เสียหายเล็กน้อย' : (damageStage <= 4 ? 'เสียหายปานกลาง' : (damageStage <= 6 ? 'เสียหายหนัก' : 'ควันขึ้น'))))
    : (player.locale === 'id'
    ? (damageStage === 0 ? 'Utuh' : (damageStage <= 2 ? 'Rusak Ringan' : (damageStage <= 4 ? 'Rusak Sedang' : (damageStage <= 6 ? 'Rusak Berat' : 'Berasap'))))
    : damageState.label));

  const localizedDetail = player.locale === 'en'
    ? (damageStage === 0 ? 'Cyber defense zhirah is completely intact.' : (damageStage <= 2 ? 'Armor lightly damaged, keep alert.' : (damageStage <= 4 ? 'Barrier failing, dangerous!' : (damageStage <= 6 ? 'Armor failing, critical damage!' : 'Firewall burning, emergency!'))))
    : (player.locale === 'th'
    ? (damageStage === 0 ? 'เกราะไซเบอร์สมบูรณ์ 100%' : (damageStage <= 2 ? 'ชำรุดเล็กน้อย โปรดระมัดระวัง' : (damageStage <= 4 ? 'บาเรียใกล้แตก อันตราย!' : (damageStage <= 6 ? 'เกราะชำรุดหนัก วิกฤต!' : 'ไฟร์วอลล์ไหม้ ขอความช่วยเหลือฉุกเฉิน!'))))
    : (player.locale === 'id'
    ? (damageStage === 0 ? 'Armor siber benar-benar utuh.' : (damageStage <= 2 ? 'Rusak ringan, tetap waspada.' : (damageStage <= 4 ? 'Pelindung mulai gagal, bahaya!' : (damageStage <= 6 ? 'Armor gagal, kondisi kritis!' : 'Firewall terbakar, darurat!'))))
    : damageState.detail));

  const rulesText = player.locale === 'en'
    ? `Wrong answers: ${wrongCount}. Rule: 0 intact, 1-2 light, 3-4 moderate, 5-6 severe, 7+ smoking.`
    : (player.locale === 'th'
    ? `ตอบผิดสะสม ${wrongCount} ข้อ กฎ: 0 สมบูรณ์, 1-2 เล็กน้อย, 3-4 ปานกลาง, 5-6 หนัก, 7+ ควันขึ้น`
    : (player.locale === 'id'
    ? `Jawaban salah: ${wrongCount}. Aturan: 0 utuh, 1-2 ringan, 3-4 sedang, 5-6 berat, 7+ berasap.`
    : `目前答錯 ${wrongCount} 題。規則：0 題完整，1-2 輕損，3-4 中損，5-6 重損，7 題以上冒煙。`));

  return (
    <div className={`damage-meter damage-stage-${damageStage}`} aria-label={player.locale === 'en' ? 'Armor status' : '裝備破損狀態'}>
      <div className="damage-meter-copy">
        <strong>{localizedLabel}</strong>
        <span>{localizedDetail}</span>
      </div>
      <div className="damage-track" aria-hidden="true">
        {damageStates.map((state) => (
          <span
            className={state.stage <= damageStage ? 'is-active' : ''}
            key={state.stage}
          />
        ))}
      </div>
      <small>{rulesText}</small>
    </div>
  );
}

function CardReveal({ hero, card, onContinue, uiCopy }) {
  const cardArt = card.artByHero?.[hero.id] || hero.cardArt;
  const tGacha = uiCopy?.gacha || {};
  const tBattle = uiCopy?.battle || {};

  return (
    <section className="screen card-screen">
      <div className="screen-heading">
        <span>{tGacha.title || '技能卡取得'}</span>
        <h2>{card.name}</h2>
      </div>
      <div className={`skill-card rarity-${card.rarity.toLowerCase()}`}>
        <span className="card-shine" aria-hidden="true" />
        <span className="card-burst" aria-hidden="true" />
        <span className="rarity">{card.rarity}</span>
        <CroppedAsset
          source={cardArt}
          cropClass={card.cropClass || hero.cardCropClass}
          label={`${hero.name}技能卡`}
          className="skill-card-art"
        />
        <strong>{card.concept}</strong>
      </div>
      <button className="primary-button" type="button" onClick={onContinue}>
        {tBattle.nextStageButton || '繼續挑戰'}
      </button>
    </section>
  );
}

function Result({ player, hero, score, answers, cards, duration, saveState, onLeaderboard, onReplay, uiCopy }) {
  const correctCount = answers.filter((answer) => answer.correct).length;
  const passed = score >= PASS_SCORE;
  const resultArt = passed ? hero.successArt : hero.damageArts?.[4] || hero.failureArt;

  const tResult = uiCopy?.result || {};
  const tLeaderboard = uiCopy?.leaderboard || {};

  const resultTitle = passed 
    ? (tResult.perfect && correctCount === 10 ? tResult.perfect.replace('{nickname}', player.nickname) : (tResult.pass ? tResult.pass.replace('{nickname}', player.nickname) : `${player.nickname} 挑戰成功`))
    : `${player.nickname} ${player.locale === 'en' ? 'Challenge Failed' : (player.locale === 'th' ? 'ภารกิจล้มเหลว' : (player.locale === 'id' ? 'Tantangan Gagal' : '挑戰失敗'))}`;

  const resultMessage = passed
    ? (tResult.passMessage || '資安防線升級成功，今天的企業世界又更安全了一點。')
    : (tResult.failMessage || '分數未達 70 分，這次先回訓練場補強觀念，再挑戰一次就會更穩。');

  return (
    <section className={`screen result-screen ${passed ? 'is-pass' : 'is-fail'}`}>
      <div className="screen-heading">
        <span>{passed ? (player.locale === 'en' ? 'Mission Cleared' : (player.locale === 'th' ? 'ภารกิจสำเร็จ' : (player.locale === 'id' ? 'Misi Selesai' : '任務完成'))) : (player.locale === 'en' ? 'Mission Failed' : (player.locale === 'th' ? 'ภารกิจไม่สำเร็จ' : (player.locale === 'id' ? 'Misi Gagal' : '任務未完成')))}</span>
        <h2>{resultTitle}</h2>
      </div>
      <CroppedAsset
        source={resultArt}
        cropClass="asset-contain"
        label={passed ? `${hero.name}成功` : `${hero.name}失敗`}
        className="result-hero"
      />
      {passed && <div className="victory-sparkles" aria-hidden="true" />}
      <div className="result-grid">
        <span>{tLeaderboard.hero || '角色'}</span><strong>{hero.name}</strong>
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
          {tResult.leaderboardButton || '查看排行榜'}
        </button>
        <button className="ghost-button" type="button" onClick={onReplay}>
          {tResult.playAgainButton || '再玩一次'}
        </button>
      </div>
    </section>
  );
}

function Leaderboard({ entries, canPlay, onReplay, onAdmin, player, uiCopy }) {
  const tLeaderboard = uiCopy?.leaderboard || {};
  const tResult = uiCopy?.result || {};

  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Top 10</span>
        <h2>{tLeaderboard.title || '企業勇者排行榜'}</h2>
      </div>
      <div className="leaderboard-list">
        {entries.map((entry) => (
          <div className="leaderboard-row" key={`${entry.rank}-${entry.nickname}`}>
            <strong>#{entry.rank}</strong>
            <span>{entry.nickname}</span>
            <span>{entry.score} {player.locale === 'en' ? 'pts' : (player.locale === 'th' ? 'คะแนน' : (player.locale === 'id' ? 'poin' : '分'))}</span>
            <span>{entry.duration}</span>
            <small>{entry.hero}</small>
          </div>
        ))}
      </div>
      <button className="primary-button" type="button" disabled={!canPlay} onClick={onReplay}>
        {tResult.playAgainButton || '再挑戰一次'}
      </button>
      <button className="ghost-button" type="button" onClick={onAdmin}>
        {player.locale === 'en' ? 'Admin Panel' : (player.locale === 'th' ? 'ผู้ดูแลระบบ' : (player.locale === 'id' ? 'Panel Admin' : '管理匯出'))}
      </button>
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
      setRuns(loadedRuns);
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
              placeholder="admin@company.com"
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
      </div>
      <p className="tiny-copy">{status}</p>
      <div className="button-row">
        <button className="primary-button" type="button" onClick={downloadCsv} disabled={runs.length === 0}>
          匯出 CSV
        </button>
        <button className="ghost-button" type="button" onClick={loadRuns}>
          重新讀取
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

export default App;
