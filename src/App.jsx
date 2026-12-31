import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useQuest, views, preloadPhaserBattle } from './hooks/useQuest.js';
import { BossGuide } from './components/BossGuide.jsx';
import { Figure, GearPanel, HeroFigure } from './components/Equipment.jsx';
import { equipmentForRun } from './data/equipment.js';
import { gearCopy } from './data/gearCopy.js';
import { practiceIds } from './data/practice.js';
import { missionCopy } from './data/mission.js';

import { PracticeReport } from './components/Rewards.jsx';
import { SoundControls, HomeButton, Explanation } from './components/GameControls.jsx';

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
    answerQuestion, continueAfterFeedback, resetRun, retryMissed, reviewed,
  } = useQuest(player.locale);

  function start() {
    if (import.meta.env.PROD && navigator.serviceWorker) {
      navigator.serviceWorker.ready.then(reg=>reg.active?.postMessage('download-trial')).catch(()=>{});
    }
    audio.playSfx('click');
    resetRun();
    setView(views.HERO);
  }
  function home() {
    setView(views.HOME);
    resetRun();
  }

  return (
    <main className="app-shell trial-shell" lang={player.locale}>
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
        {view === views.REPORT && <PracticeReport audio={audio} reviewed={reviewed} onSfx={audio.playSfx} gear={gear} states={damageStates}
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
      <SoundControls audio={audio} locale={player.locale} home />
      <div className="home-actions">
        {!onStart && <a className="space-entry" href={'/online/?lang='+player.locale}>
          {{en:'Join battle',th:'เข้าร่วมการต่อสู้',id:'Gabung pertempuran'}[player.locale] || '加入對戰時空'} <span>→</span>
        </a>}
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
                  onClick={() => { audio.playSfx('click'); setDifficulty(item); }}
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
        if (active) setReady(event.data === 'pulse-ready');
      };
      navigator.serviceWorker.controller.postMessage('check-pulse', [channel.port2]);
    };
    const downloaded = event => { if (event.data==='pulse-ready') setReady(true); };
    navigator.serviceWorker.addEventListener('message', downloaded);
    navigator.serviceWorker.addEventListener('controllerchange', check);
    navigator.serviceWorker.ready.then(check).catch(() => {});
    return () => {
      active = false;
      channel?.port1.close();
      navigator.serviceWorker.removeEventListener('message', downloaded);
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


export function HeroSelect({ onSfx, onExit, heroes, states, onChoose, player }) {
  const gear = equipmentForRun([]);
  const { locale } = player;
  const m = missionCopy(locale);
  const g = gearCopy(locale);
  return <section className="screen hero-select" lang={locale}>
    <header className="play-head">
      <HomeButton locale={locale} onExit={onExit} />
      <h2>{m.select}</h2>
      <BossGuide locale={locale} onSfx={onSfx} />
    </header>
    <p className="dispatch">{player.dispatch || m.startLine}</p>
    <div className="hero-grid forge-roster">
      {Object.values(heroes).map(hero =>
        <article className="hero-card" key={hero.id} data-hero={hero.id}>
          <HeroFigure hero={hero} gear={gear} className="hero-card-art"/>
          <div className="hero-bio">
            <h3>{hero.name}</h3>
            <span>{hero.title}</span>
            <p>{hero.weapon} · {g[hero.id+'Skills'][0]}</p>
            <GearPanel onSfx={onSfx} hero={hero} gear={gear} locale={locale} states={states} preview/>
          </div>
          <button className="hero-choose" type="button" aria-label={m.choose + ' ' + hero.name}
            onClick={() => onChoose(hero.id)}>{m.choose} <span aria-hidden="true">→</span></button>
        </article>)}
    </div>
    <p className="selection-rule"><span aria-hidden="true">✦ </span>{m.rule}</p>
  </section>;
}

export function Battle({
  hero, level, levelIndex, score, difficulty, gear, damageStates, feedback, audio,
  onExit, showReport, onAnswer, answers, onContinue, player, uiCopy,
}) {
  const { locale } = player;
  const m = missionCopy(locale);
  const g = gearCopy(locale);
  const before = feedback?.before || gear;
  const [take, setTake] = useState(0);
  const promoted = before.rank < gear.rank;
  const final = level.isFinalBoss;
  const copy = uiCopy.battle;
  const hint = ['IT Support <it@help-desk.example>',m.gateLine,m.bridgeLine,m.call,m.ransom,m.qr,m.patch,m.access,m.cloud,m.core][levelIndex];
  const won = feedback?.correct;
  const bonus = promoted ? m.boost : gear.damage ? m.recover : m.bonus;
  return <section className={`screen battle-screen mission mission-${level.id} ${final ? 'final-boss-screen' : ''}`} lang={locale}>
    <header className="play-head">
      <HomeButton locale={locale} onExit={onExit}/>
      <div className="track">
        <div className="hud">
          <span>{player.nick && <b className="space-nick">{player.nick} </b>}{String(level.id).padStart(2,'0')} / 10</span>
          <span aria-label={copy.scoreLabel + ' ' + score}><i aria-hidden="true">★</i> {score}</span>
          <span className="wear-hud" data-damage={gear.damage}>{g.damage} {gear.damage}/4</span>
        </div>
        <div className="route-lights" aria-hidden="true">
          {practiceIds.map(id => {
            const answer = answers.find(item => item.levelId === id);
            return <i key={id} className={answer ? (answer.correct ? 'secured' : 'breach') : id === level.id ? 'active' : ''}/>;
          })}
        </div>
      </div>
      <SoundControls audio={audio} locale={locale}/>
    </header>
    <div className="encounter" data-hero={hero.id} data-rank={gear.rank} data-damage={gear.damage}>
      <Suspense fallback={<BattleLoading hero={hero} level={level} gear={gear} />}>
        <PhaserBattle key={level.id + '-' + take} onSfx={audio.playSfx} onReplay={() => setTake(n => n+1)}
          hero={hero} level={level} before={before} gear={gear} feedback={feedback} locale={locale}/>
      </Suspense>
      <GearPanel onSfx={audio.playSfx} gear={gear} hero={hero} states={damageStates} locale={locale}
        remaining={practiceIds.length - answers.length} promoted={promoted}/>
    </div>
    {!feedback ? <div className="question-panel">
      <div className="urgent-mail"><span aria-hidden="true">{['✉','⌘','⚠','☎','⚡','▦','↻','⊖','☁','✦'][levelIndex]}</span>
        <small>{hint}</small>
      </div>
      <p>{level.question}</p>
      <div className="answer-grid">
        {level.options.map((option,index) =>
          <button key={level.optionIds[index]} type="button"
            className={difficulty === 'easy' && index === level.answerIndex ? 'is-hinted-answer' : ''}
            onClick={() => onAnswer(index)}>
            <span aria-hidden="true">{'ABCD'[index]}</span>{option}
          </button>)}
      </div>
    </div> :
      <div role="status" className={`feedback ${won ? 'is-correct' : 'is-wrong'}`}>
        <div className="result-line">
          <strong>{won ? m.correct : m.wrong}</strong>
          {promoted && <b className="upgrade-caption" data-rank={gear.rank}>+10 ✦ Lv.{gear.rank}</b>}
          {!won && <b className="condition-note">{g.misses} ×{gear.wrongCount} · {damageStates[gear.damage].label}</b>}
          {won && !promoted && <b>+10</b>}
        </div>
        <div className="loot">
          {won ? <img data-skill={level.id} src={level.card.artByHero[hero.id]} alt=""/> : <Figure src={level.art} frame={2} label={level.boss}/>}
          <div>
            <small>{won ? bonus : level.boss}</small>
            <strong>{won ? level.card.name : g.counters[levelIndex]}</strong>
            <p>{m.tips[levelIndex]}</p>
          </div>
        </div>
        <p className="answer-recap">{won ? m.choice : m.solution} · {level.options[level.answerIndex]}</p>
        <footer>
          <Explanation level={level} feedback={feedback} locale={locale} onSfx={audio.playSfx}/>
          <button className="advance" onClick={onContinue}>{showReport ? m.report : final ? copy.finishButton : copy.nextStageButton} <span aria-hidden="true">→</span></button>
        </footer>
      </div>}
  </section>;
}

function BattleLoading({ hero, level, gear }) {
  return <div className="battle-canvas battle-loading">
    <HeroFigure hero={hero} gear={gear} className="standby-hero" />
    <Figure src={level.art} label={level.boss} className="standby-boss" />
  </div>;
}
