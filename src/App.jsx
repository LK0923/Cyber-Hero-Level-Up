import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { heroes, levels, mockLeaderboard, storyBeats } from './data/gameContent.js';
import { useGameAudio } from './hooks/useGameAudio.js';
import {
  eventAllowsPlay,
  getAdminRuns,
  getEventStatus,
  getTopLeaderboard,
  runsToCsv,
  saveCompletedRun,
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
        setSaveState({
          status: 'saved',
          message: result.source === 'firebase' ? '成績已寫入 Firebase。' : '成績已儲存在本機測試資料。',
        });
        refreshLeaderboard();
      })
      .catch((error) => {
        setSaveState({ status: 'error', message: `成績儲存失敗：${error.message}` });
      });
  }, [answers, cards, finishedAt, hero, player, refreshLeaderboard, startedAt, view]);

  function startGame() {
    if (!canPlayEvent) return;
    audio.playSfx('click');
    setPlayer(initialPlayer);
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
      <div className="phone-frame">
        {view === views.HOME && (
          <Home
            eventLoading={eventLoading}
            canPlay={canPlayEvent}
            onStart={startGame}
          />
        )}
        {view === views.PROFILE && (
          <Profile player={player} setPlayer={setPlayer} onSubmit={submitProfile} />
        )}
        {view === views.HERO && <HeroSelect onChoose={chooseHero} />}
        {view === views.STORY && (
          <Story hero={hero} onContinue={() => setView(views.BATTLE)} onSfx={audio.playSfx} />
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
          />
        )}
        {view === views.CARD && (
          <CardReveal
            hero={hero}
            card={cards[cards.length - 1]}
            onContinue={goNextLevel}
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
          />
        )}
        {view === views.LEADERBOARD && (
          <Leaderboard entries={leaderboard} canPlay={canPlayEvent} onReplay={startGame} onAdmin={() => setView(views.ADMIN)} />
        )}
        {view === views.ADMIN && (
          <AdminPanel onBack={() => setView(views.HOME)} />
        )}
      </div>
    </main>
  );
}

function Home({ eventLoading, canPlay, onStart }) {
  return (
    <section className="screen home-screen">
      <div className="home-key-art" role="img" aria-label="我持續升級主視覺：男女勇者面對暗黑 Boss 軍團" />
      <button className="home-start-button" type="button" disabled={!canPlay || eventLoading} onClick={onStart}>
        {canPlay ? '開始任務' : '準備中'}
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

function Profile({ player, setPlayer, onSubmit }) {
  const idValid = /^\d{4}$/.test(player.employeeId);
  const nicknameValid = player.nickname.trim().length >= 2 && player.nickname.trim().length <= 12;
  const canSubmit = player.consentAccepted && idValid && player.name.trim() && nicknameValid;

  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Step 1</span>
        <h2>玩家資料</h2>
      </div>
      <div className="notice-panel">
        <strong>資料使用告知</strong>
        <p>
          本活動會記錄員工編號、姓名、暱稱、角色、答題結果、分數與通關時間。
          排行榜僅顯示暱稱、分數、通關時間與角色。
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
          我已了解並同意上述資料使用方式
        </label>
      </div>
      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          員工編號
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
          {player.employeeId && !idValid && <small>請輸入 4 位數字；後台會自動加上 M 前綴。</small>}
        </label>
        <label>
          姓名
          <input
            value={player.name}
            placeholder="王小明"
            onChange={(event) =>
              setPlayer((current) => ({ ...current, name: event.target.value }))
            }
          />
        </label>
        <label>
          排行榜暱稱
          <input
            value={player.nickname}
            placeholder="不點連結"
            maxLength={12}
            onChange={(event) =>
              setPlayer((current) => ({ ...current, nickname: event.target.value }))
            }
          />
          {player.nickname && !nicknameValid && <small>暱稱需 2 到 12 字。</small>}
        </label>
        <button className="primary-button" type="submit" disabled={!canSubmit}>
          前往角色選擇
        </button>
      </form>
    </section>
  );
}

function HeroSelect({ onChoose }) {
  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Step 2</span>
        <h2>選擇企業勇者</h2>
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
            <h3>{hero.title}</h3>
            <p>{hero.style}</p>
            <p className="weapon-line">{hero.weapon}</p>
            <button type="button" onClick={() => onChoose(hero.id)}>
              選擇{hero.name}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function Story({ hero, onContinue, onSfx }) {
  return (
    <section className="screen story-screen">
      <div className="screen-heading">
        <span>劇情開場</span>
        <h2>{hero.title}出擊</h2>
      </div>
      <CroppedAsset
        source={hero.art}
        cropClass={hero.cropClass}
        label={hero.name}
        className="story-hero"
      />
      <div className="story-list">
        {storyBeats.map((beat) => (
          <p key={beat}>{beat}</p>
        ))}
      </div>
      <button className="primary-button" type="button" onClick={() => {
        onSfx('boss');
        onContinue();
      }}>
        進入第 1 關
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
}) {
  const isFinalBoss = level.isFinalBoss;

  return (
    <section className={`screen battle-screen ${isFinalBoss ? 'final-boss-screen' : ''}`}>
      <div className="hud">
        <span>{levelIndex + 1}/10</span>
        <span>{score} 分</span>
        <span>破損 {damageStage}/4</span>
      </div>
      {isFinalBoss && (
        <div className="final-boss-banner">
          <strong>FINAL BOSS</strong>
          <span>暗黑勒索軍團核心現身</span>
        </div>
      )}
      <Suspense fallback={<BattleLoading hero={hero} level={level} damageStage={damageStage} lastResult={lastBattleResult} />}>
        <PhaserBattle
          hero={hero}
          level={level}
          lastResult={lastBattleResult}
          damageStage={damageStage}
        />
      </Suspense>
      <div className="battle-damage-panels" aria-hidden="true">
        <DamageMeter damageStage={damageStage} damageState={damageState} wrongCount={wrongCount} />
        <DamagePortrait hero={hero} damageStage={damageStage} damageState={damageState} />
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
          <strong>{feedback.correct ? '答對！取得技能卡' : '答錯！Boss 反擊'}</strong>
          <p>{feedback.level.explanation}</p>
          <button type="button" onClick={onContinue}>
            {feedback.correct ? '查看技能卡' : '前往下一關'}
          </button>
        </div>
      )}
      <AudioControls audio={audio} compact />
    </section>
  );
}

function BattleLoading({ hero, level, damageStage, lastResult }) {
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
        <span className="battle-stage-label">第 {level.id} 關</span>
        <span className="battle-status-label">{lastResult ? '戰鬥演出載入中...' : '戰鬥場景載入中...'}</span>
      </div>
    </div>
  );
}

function DamagePortrait({ hero, damageStage, damageState }) {
  const damageArt = hero.damageArts?.[damageStage] || (damageStage >= 4 ? hero.failureArt : hero.art);

  return (
    <div className={`damage-portrait damage-portrait-${damageStage}`}>
      <div
        className={`damage-portrait-art ${hero.cropClass}`}
        role="img"
        aria-label={`${hero.name}${damageState.label}`}
        style={{ '--asset-image': `url(${damageArt})` }}
      />
      <div className="damage-cracks" aria-hidden="true" />
      <div className="damage-smoke" aria-hidden="true" />
      <div className="damage-caption">
        <strong>{damageState.label}</strong>
        <span>{damageState.visual} · {damageStage}/4</span>
      </div>
    </div>
  );
}

function AudioControls({ audio, compact = false }) {
  return (
    <div className={`audio-controls ${compact ? 'is-compact' : ''}`}>
      <label>
        <input
          type="checkbox"
          checked={audio.audioEnabled}
          onChange={(event) => audio.setAudioEnabled(event.target.checked)}
        />
        音效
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

function DamageMeter({ damageStage, damageState, wrongCount }) {
  return (
    <div className={`damage-meter damage-stage-${damageStage}`} aria-label="裝備破損狀態">
      <div className="damage-meter-copy">
        <strong>{damageState.label}</strong>
        <span>{damageState.detail}</span>
      </div>
      <div className="damage-track" aria-hidden="true">
        {damageStates.map((state) => (
          <span
            className={state.stage <= damageStage ? 'is-active' : ''}
            key={state.stage}
          />
        ))}
      </div>
      <small>目前答錯 {wrongCount} 題。規則：0 題完整，1-2 輕損，3-4 中損，5-6 重損，7 題以上冒煙。</small>
    </div>
  );
}

function CardReveal({ hero, card, onContinue }) {
  const cardArt = card.artByHero?.[hero.id] || hero.cardArt;

  return (
    <section className="screen card-screen">
      <div className="screen-heading">
        <span>技能卡取得</span>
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
        繼續挑戰
      </button>
    </section>
  );
}

function Result({ player, hero, score, answers, cards, duration, saveState, onLeaderboard, onReplay }) {
  const correctCount = answers.filter((answer) => answer.correct).length;
  const passed = score >= PASS_SCORE;
  const resultArt = passed ? hero.successArt : hero.damageArts?.[4] || hero.failureArt;
  const resultTitle = passed ? `${player.nickname} 挑戰成功` : `${player.nickname} 挑戰失敗`;
  const resultMessage = passed
    ? '資安防線升級成功，今天的企業世界又更安全了一點。'
    : '分數未達 70 分，這次先回訓練場補強觀念，再挑戰一次就會更穩。';

  return (
    <section className={`screen result-screen ${passed ? 'is-pass' : 'is-fail'}`}>
      <div className="screen-heading">
        <span>{passed ? '任務完成' : '任務未完成'}</span>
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
        <span>角色</span><strong>{hero.name}</strong>
        <span>分數</span><strong>{score}</strong>
        <span>答對</span><strong>{correctCount} / 10</strong>
        <span>通關時間</span><strong>{duration}</strong>
        <span>技能卡</span><strong>{cards.length} 張</strong>
      </div>
      {saveState.message && (
        <p className={`save-state save-${saveState.status}`}>{saveState.message}</p>
      )}
      <p className="encourage">{resultMessage}</p>
      <div className="button-row">
        <button className="primary-button" type="button" onClick={onLeaderboard}>
          查看排行榜
        </button>
        <button className="ghost-button" type="button" onClick={onReplay}>
          再玩一次
        </button>
      </div>
    </section>
  );
}

function Leaderboard({ entries, canPlay, onReplay, onAdmin }) {
  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Top 10</span>
        <h2>企業勇者排行榜</h2>
      </div>
      <div className="leaderboard-list">
        {entries.map((entry) => (
          <div className="leaderboard-row" key={`${entry.rank}-${entry.nickname}`}>
            <strong>#{entry.rank}</strong>
            <span>{entry.nickname}</span>
            <span>{entry.score} 分</span>
            <span>{entry.duration}</span>
            <small>{entry.hero}</small>
          </div>
        ))}
      </div>
      <button className="primary-button" type="button" disabled={!canPlay} onClick={onReplay}>
        再挑戰一次
      </button>
      <button className="ghost-button" type="button" onClick={onAdmin}>
        管理匯出
      </button>
    </section>
  );
}

function AdminPanel({ onBack }) {
  const [runs, setRuns] = useState([]);
  const [status, setStatus] = useState('尚未讀取');

  const loadRuns = useCallback(async () => {
    setStatus('讀取中...');
    try {
      const loadedRuns = await getAdminRuns();
      setRuns(loadedRuns);
      setStatus(`已讀取 ${loadedRuns.length} 筆紀錄`);
    } catch (error) {
      setStatus(`讀取失敗：${error.message}`);
    }
  }, []);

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

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const totalPlayers = new Set(runs.map((run) => run.employeeNo)).size;
  const averageScore = runs.length
    ? Math.round(runs.reduce((sum, run) => sum + Number(run.score || 0), 0) / runs.length)
    : 0;

  return (
    <section className="screen scroll-screen">
      <div className="screen-heading">
        <span>Admin</span>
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
      <button className="ghost-button" type="button" onClick={onBack}>
        回首頁
      </button>
    </section>
  );
}

export default App;
