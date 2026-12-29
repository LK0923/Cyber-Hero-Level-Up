import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useQuest, views, preloadPhaserBattle } from './hooks/useQuest.js';
import { BossGuide } from './components/BossGuide.jsx';
import { Figure, GearPanel, HeroFigure } from './components/Equipment.jsx';
import { equipmentForRun } from './data/equipment.js';
import { gearCopy } from './data/gearCopy.js';
import { practiceIds, keepWins } from './data/practice.js';
import { missionCopy } from './data/mission.js';

const PhaserBattle = lazy(preloadPhaserBattle);

const difficultyLabels = {
  easy: {
    'zh-TW': '簡單',
    'zh-Hant': '簡單',
    en: 'Easy',
    th: 'ง่าย',
    id: 'Mudah',
  },
  normal: {
    'zh-TW': '普通',
    'zh-Hant': '普通',
    en: 'Normal',
    th: 'ปกติ',
    id: 'Normal',
  },
  hard: {
    'zh-TW': '困難',
    'zh-Hant': '困難',
    en: 'Hard',
    th: 'ยาก',
    id: 'Sulit',
  },
};

function localizeDifficulty(difficulty, locale) {
  return difficultyLabels[difficulty]?.[locale] || difficultyLabels[difficulty]?.['zh-TW'] || difficulty;
}

// Public ten-stage build. Only the language and audio preferences are needed.
export default function App() {
  const [player, setPlayer] = useState({ locale: 'zh-TW' });
  const {
    view, setView, heroes, hero, levels, answers, feedback, score, levelIndex, currentLevel,
    difficulty, setDifficulty, gear, audio, uiCopy, damageStates, chooseHero,
    answerQuestion, continueAfterFeedback, resetRun, retryMissed,
  } = useQuest(player.locale);

  function start() {
    audio.playSfx('click');
    resetRun();
    setView(views.HERO);
  }
  function home() {
    setView(views.HOME);
    resetRun();
  }

  return (
    <main className="app-shell">
      <div className={`phone-frame ${gear.damage >= 3 && view === views.BATTLE ? 'critical-pulse-active' : ''}`}>
        {view === views.HOME && <Home player={player} setPlayer={setPlayer} uiCopy={uiCopy}
          difficulty={difficulty} setDifficulty={setDifficulty} audio={audio} onDemo={start} />}
        {view === views.HERO && <HeroSelect onSfx={audio.playSfx} onExit={home}
          heroes={heroes} states={damageStates} player={player}
          onChoose={id => { chooseHero(id); setView(views.BATTLE); }} />}
        {view === views.BATTLE && <Battle hero={hero} level={currentLevel} levelIndex={levelIndex}
          difficulty={difficulty} score={score} gear={gear} damageStates={damageStates} feedback={feedback}
          audio={audio} onExit={home} answers={answers} showReport={answers.length === levels.length}
          onAnswer={answerQuestion} onContinue={() => continueAfterFeedback()} player={player} uiCopy={uiCopy} />}
        {view === views.REPORT && <PracticeReport onSfx={audio.playSfx} gear={gear} states={damageStates}
          levels={levels} hero={hero} answers={answers} locale={player.locale}
          onRetry={retryMissed} onReplay={start} onExit={home} />}
      </div>
    </main>
  );
}

export function Home({ online, player, setPlayer, eventLoading, canPlay, difficulty, setDifficulty, audio, onStart, onDemo, onAdmin, onLeaderboard, uiCopy }) {
  const Title = onAdmin ? 'button' : 'div';
  const t = uiCopy?.home || {};
  const difficultyTitle = t.difficultyTitle || (player.locale === 'en'
    ? 'Difficulty'
    : (player.locale === 'th'
    ? 'ระดับความยาก'
    : (player.locale === 'id'
    ? 'Tingkat Kesulitan'
    : '難度')));
  const adminTapCountRef = useRef(0);
  const adminTapTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (adminTapTimerRef.current) {
        clearTimeout(adminTapTimerRef.current);
      }
    };
  }, []);

  const audible = audio.audioEnabled && (audio.musicEnabled || audio.sfxEnabled);
  function handleTitleTap() {
    adminTapCountRef.current += 1;

    if (adminTapTimerRef.current) {
      clearTimeout(adminTapTimerRef.current);
    }

    if (adminTapCountRef.current >= 5) {
      adminTapCountRef.current = 0;
      onAdmin();
      return;
    }

    adminTapTimerRef.current = setTimeout(() => {
      adminTapCountRef.current = 0;
    }, 2500);
  }

  return (
    <section className={`screen home-screen ${onStart ? '' : 'trial-home'}`}>
      <Title
        className="home-key-art home-title-trigger"
        type={onAdmin ? 'button' : undefined}
        aria-label="Cyber Hero - Level Up"
        onClick={onAdmin ? handleTitleTap : undefined}
      >
        <span lang={player.locale} className="game-wordmark">{t.title || '我持續升級'}</span>
        <span className="game-subtitle">{t.subtitle || 'Cyber Hero · Level Up'}</span>
      </Title>
      <div className="home-lang-select" style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10 }}>
        <select
          aria-label="Language"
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
      <button
        className={`home-audio-button ${audible ? 'is-on' : 'is-off'}`}
        type="button"
        aria-label={audible ? '關閉音效' : '開啟音效'}
        aria-pressed={audible}
        onClick={() => {
          if (!audio.sfxEnabled && !audio.musicEnabled) {
            audio.setSfxEnabled(true);
            audio.setMusicEnabled(true);
            audio.setAudioEnabled(true);
          } else audio.setAudioEnabled(!audio.audioEnabled);
        }}
      >
        <SpeakerIcon muted={!audible} />
      </button>
      <div className="home-actions">
        <PracticeBar locale={player.locale} onDemo={onDemo} />
        {onStart && <button className="home-start-button" type="button" disabled={!canPlay || eventLoading} onClick={onStart}>
          {!online ? missionCopy(player.locale).offline : canPlay ? (t.startButton || '開始任務') : (player.locale === 'en' ? 'Preparing...' : (player.locale === 'th' ? 'กำลังเตรียมการ' : (player.locale === 'id' ? 'Menyiapkan...' : '準備中')))}
        </button>}
        <div className="home-secondary-actions">
          <div className="difficulty-panel" aria-label={difficultyTitle}>
            <div className="difficulty-options">
              {['easy', 'normal', 'hard'].map((item) => (
                <button
                  className={difficulty === item ? 'is-active' : ''}
                  key={item}
                  type="button"
                  aria-pressed={difficulty === item}
                  onClick={() => setDifficulty(item)}
                >
                  {localizeDifficulty(item, player.locale)}
                </button>
              ))}
            </div>
          </div>
          {onLeaderboard ? <button className="home-leaderboard-button" type="button" onClick={onLeaderboard}>
            {t.leaderboardButton || '勇者榜'}
          </button> : <BossGuide locale={player.locale} onSfx={audio.playSfx} />}
        </div>
      </div>
    </section>
  );
}

function PracticeBar({locale, onDemo}) {
  const m = missionCopy(locale);
  const modal = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !navigator.serviceWorker) return;
    let active = true;
    let channel;
    const check = () => {
      if (!active || !navigator.serviceWorker.controller) return;
      channel?.port1.close();
      channel = new MessageChannel();
      channel.port1.onmessage = event => {
        if (active) setReady(event.data === 'forge-ready');
      };
      navigator.serviceWorker.controller.postMessage('check-forge', [channel.port2]);
    };
    navigator.serviceWorker.addEventListener('controllerchange', check);
    navigator.serviceWorker.ready.then(check).catch(() => {});
    return () => {
      active = false;
      channel?.port1.close();
      navigator.serviceWorker.removeEventListener('controllerchange', check);
    };
  }, []);
  return <div className="practice-bar">
    <button onClick={onDemo}>{m.demo}{ready && <small>✓ {m.ready}</small>}</button>
    {!window.matchMedia('(display-mode: standalone)').matches && !navigator.standalone &&
      <button onClick={() => modal.current.showModal()}>{m.install}</button>}
    <dialog ref={modal}>
      <strong>iOS · Safari</strong><p>{m.ios}</p>
      <strong>Android · Chrome</strong><p>{m.android}</p>
      <button onClick={() => modal.current.close()}>OK</button>
    </dialog>
  </div>;
}

function SpeakerIcon({ muted = false }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      {muted ? (
        <>
          <path d="M17 9l4 4" />
          <path d="M21 9l-4 4" />
        </>
      ) : (
        <>
          <path d="M16 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
        </>
      )}
    </svg>
  );
}

export function HeroSelect({ onSfx, onExit, heroes, states, onChoose, player }) {
  const gear = equipmentForRun([]);
  const m = gearCopy(player.locale);
  return (
    <section className="screen scroll-screen hero-select">
      <div className="screen-heading">
        <div className="guide-row">
          <span>{onExit ? 'MISSION 01' : 'Step 2'}</span>
          <BossGuide locale={player.locale} onSfx={onSfx} />
        </div>
        <h2>{player.locale === 'en' ? 'Choose Cyber Hero' : (player.locale === 'th' ? 'เลือกฮีโร่ไซเบอร์' : (player.locale === 'id' ? 'Pilih Hero Siber' : '選擇企業勇者'))}</h2>
      </div>
      {onExit && <button className="demo-back" onClick={onExit}>← {missionCopy(player.locale).home} · {missionCopy(player.locale).practice}</button>}
      {onExit && <p className="dispatch">{missionCopy(player.locale).intro}</p>}
      <div className="hero-grid forge-roster">
        {Object.values(heroes).map((hero) => (
          <article className="hero-card" key={hero.id} data-hero={hero.id}>
            <HeroFigure hero={hero} gear={gear} className="hero-card-art" />
            <div className="hero-bio">
              <h3>{hero.name}</h3>
              <span>{hero.title}</span>
              <p>{hero.weapon} · {m[hero.id+'Skills'][0]}</p>
              <GearPanel onSfx={onSfx} hero={hero} gear={gear} locale={player.locale} states={states} preview />
            </div>
            <button className="hero-choose" type="button" onClick={() => onChoose(hero.id)}>
              {player.locale === 'en' ? `Choose ${hero.name}` : (player.locale === 'th' ? `เลือก ${hero.name}` : (player.locale === 'id' ? `Pilih ${hero.name}` : `選擇${hero.name}`))}
            </button>
          </article>
        ))}
      </div>
      <p className="selection-rule">{m.rule}</p>
    </section>
  );
}

export function PracticeReport({ onSfx, gear, states, levels, hero, answers, locale, onRetry, onReplay, onExit }) {
  const m = missionCopy(locale);
  const wins = keepWins(answers);
  const complete = wins.length === practiceIds.length;
  return (
    <section className="screen night-report">
      <div className="screen-heading">
        <div className="guide-row">
          <span>{m.practice}</span>
          <BossGuide locale={locale} hero={hero} gear={gear} onSfx={onSfx} />
        </div>
        <h2>{m.report} · {wins.length}/{practiceIds.length}</h2>
      </div>
      <GearPanel onSfx={onSfx} gear={gear} hero={hero} states={states} locale={locale} remaining={0} summary />
      <p className="dispatch">{complete ? m.ending : m.hint}</p>
      {levels.slice(0, practiceIds.length).map(level => {
        const won = wins.some(a => a.levelId === level.id);
        return <article className={won ? 'loot won' : 'loot missed'} key={level.id}>
          {won ? <img src={level.card.artByHero[hero.id]} alt="" /> : <span>?</span>}
          <div><strong>{won ? '✓ ' + level.card.name : level.title}</strong>
            <p>{level.card.concept}</p></div>
        </article>;
      })}
      {!complete && <p className="selection-rule">{gearCopy(locale).review}</p>}
      {!complete && <button className="primary-button review" onClick={onRetry}>{m.review} · {answers.length-wins.length}</button>}
      <button className={complete ? 'primary-button' : 'ghost-button'} onClick={onReplay}>{m.retry}</button>
      <button className="demo-back" onClick={onExit}>← {m.home}</button>
    </section>
  );
}

export function Battle({
  hero,
  level,
  levelIndex,
  score,
  difficulty,
  gear,
  damageStates,
  feedback,
  audio,
  onExit, showReport, onAnswer, answers,
  onContinue,
  player,
  uiCopy,
}) {

  const m = missionCopy(player.locale);
  const g = gearCopy(player.locale);
  const before = feedback?.before || gear;
  const promoted = before.rank < gear.rank;
  const isFinalBoss = level.isFinalBoss;
  const tBattle = uiCopy?.battle || {};
  const isEasyMode = difficulty === 'easy';

  return (
    <section className={`screen battle-screen mission mission-${level.id} ${isFinalBoss ? 'final-boss-screen' : ''}`}>
      {onExit && <button className="demo-back" onClick={onExit}>← {m.home} · {m.practice}</button>}
      <div className="hud">
        <span>{onExit ? `${String(level.id).padStart(2, "0")} / 10` : tBattle.stageLabel ? tBattle.stageLabel.replace('{stage}', levelIndex + 1) : `${levelIndex + 1}/10`}</span>
        <span>{player.locale === 'zh-TW' ? score + ' 分' : tBattle.scoreLabel + ' ' + score}</span>
        <span className="wear-hud" data-damage={gear.damage}>{g.damage} {gear.damage}/4</span>
      </div>
      <div className="route-lights" aria-hidden="true">
        {practiceIds.map(id => {
          const answer = answers.find(item => item.levelId === id);
          return <i key={id} className={answer ? (answer.correct ? 'secured' : 'breach') : id === level.id ? 'active' : ''} />;
        })}
      </div>
      {isFinalBoss && (
        <div className="final-boss-banner">
          <strong>FINAL BOSS</strong>
          <span>{player.locale === 'en' ? 'Dark Ransom Legion Core Revealed' : (player.locale === 'th' ? 'แกนกลางของกองทัพแรนซัมแวร์ทมิฬปรากฏตัว' : (player.locale === 'id' ? 'Inti Pasukan Tebusan Kegelapan Muncul' : '暗黑勒索軍團核心現身'))}</span>
        </div>
      )}
      <div className="encounter" data-hero={hero.id} data-rank={gear.rank} data-damage={gear.damage}>
        <Suspense fallback={<BattleLoading hero={hero} level={level} gear={gear} />}>
          <PhaserBattle key={level.id} onSfx={audio.playSfx}
            hero={hero} level={level} before={before} gear={gear} feedback={feedback}
            locale={player.locale} />
        </Suspense>
        <GearPanel onSfx={audio.playSfx} gear={gear} hero={hero} states={damageStates} locale={player.locale} remaining={practiceIds.length - answers.length} promoted={promoted} />
      </div>
      <div className="urgent-mail">
        <span aria-hidden="true">{['✉','⌘','⚠','☎','⚡','▦','↻','⊖','☁','✦'][levelIndex]}</span>
        <div><strong>{[m.subject,m.gate,m.bridge][levelIndex] || level.title}</strong>
          <small>{['IT Support <it@help-desk.example>',m.gateLine,m.bridgeLine,m.call,m.ransom,m.qr,m.patch,m.access,m.cloud,m.core][levelIndex]}</small></div>
        {feedback?.correct && <b>{[m.verified,m.locked,m.sealed][levelIndex] || '✓'}</b>}
      </div>
      {!feedback && (
        <div className="question-panel">
          <p>{level.question}</p>
          <div className="answer-grid">
            {level.options.map((option, index) => (
              <button
                className={isEasyMode && index === level.answerIndex ? 'is-hinted-answer' : ''}
                key={option}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => onAnswer(index)}
              >
                <span aria-hidden="true">{'ABCD'[index]}</span>{option}
              </button>
            ))}
          </div>
        </div>
      )}
      {feedback && (
        <div role="status" className={`feedback ${feedback.correct ? 'is-correct' : 'is-wrong'}`}>
          <strong>{feedback.correct ? tBattle.correctResult : level.boss + ' · ' + g.counters[levelIndex]}</strong>
          {promoted && <div className="upgrade-caption" data-rank={gear.rank}>
            ✦ {g.upgrade} · Lv.{gear.rank} {g[hero.id][gear.rank-1]}
          </div>}
          {!feedback.correct && <p className="condition-note">{g.misses} ×{gear.wrongCount} · {damageStates[gear.damage].label}</p>}
          <small>{m.choice} · {level.options[feedback.optionIndex]}</small>
          <p>{level.optionFeedback[feedback.optionIndex]}</p>
          <div className="loot">
            {feedback.correct ? <img src={level.card.artByHero[hero.id]} alt="" /> : <span>?</span>}
            <div><strong>{feedback.correct ? level.card.name : level.boss}</strong>
            <p>{feedback.correct ? level.defeatedLine : level.card.concept}</p></div>
          </div>
          <details><summary>{m.why}</summary>{level.explanation}</details>
          <button onClick={onContinue}>{showReport ? m.report : isFinalBoss ? tBattle.finishButton : tBattle.nextStageButton}</button>
        </div>
      )}
      <AudioControls audio={audio} compact player={player} />
    </section>
  );
}

function BattleLoading({ hero, level, gear }) {
  return <div className="battle-canvas battle-loading">
    <HeroFigure hero={hero} gear={gear} className="standby-hero" />
    <Figure src={level.art} label={level.boss} className="standby-boss" />
  </div>;
}

function AudioControls({ audio, compact = false, player }) {
  return (
    <div className={`audio-controls ${compact ? 'is-compact' : ''}`}>
      <label>
        <input
          type="checkbox"
          checked={audio.audioEnabled && audio.sfxEnabled}
          onChange={(event) => {
            if (!audio.audioEnabled) {
              audio.setMusicEnabled(false);
              audio.setAudioEnabled(true);
            }
            audio.setSfxEnabled(event.target.checked);
          }}
        />
        {player.locale === 'en' ? 'SFX' : (player.locale === 'th' ? 'เอฟเฟกต์' : (player.locale === 'id' ? 'Efek Suara' : '音效'))}
      </label>
      <label>
        <input
          type="checkbox"
          checked={audio.audioEnabled && audio.musicEnabled}
          onChange={(event) => {
            if (!audio.audioEnabled) {
              audio.setSfxEnabled(false);
              audio.setAudioEnabled(true);
            }
            audio.setMusicEnabled(event.target.checked);
          }}
        />
        BGM
      </label>
    </div>
  );
}
