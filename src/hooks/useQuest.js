import { useEffect, useMemo, useState } from 'react';
import { getGameContent } from '../data/gameContent.js';
import { equipmentForRun, reviewBaseline, MAX_RANK, STREAK_SIZE } from '../data/equipment.js';
import { nextPracticeIndex, keepWins } from '../data/practice.js';
import { scoreFor } from '../data/combatSounds.js';
import { awardFor, medalFor } from '../data/rewards.js';
import { applyOptionOrder } from '../data/order.js';
import { useGameAudio } from './useGameAudio.js';

let phaserBattlePreloadPromise = null;
export function preloadPhaserBattle() {
  if (!phaserBattlePreloadPromise) {
    phaserBattlePreloadPromise = import('../components/PhaserBattle.jsx');
  }
  return phaserBattlePreloadPromise;
}

function preloadImage(source) {
  if (!source || typeof window === 'undefined') return;
  const image = new Image();
  image.decoding = 'async';
  image.src = source;
}

function preloadBattleAssets(hero, levels, levelIndex, gear) {
  if (!hero) return;
  const urls = [
    hero.packs.idle, hero.packs[gear.rank+'-moves'], hero.packs[gear.rank+'-wear'],
    ...levels.slice(levelIndex, levelIndex+2).map(level => level.art),
  ];
  if (gear.rank < MAX_RANK && gear.streak % STREAK_SIZE === STREAK_SIZE - 1) {
    urls.push(hero.packs[(gear.rank + 1)+'-moves']);
    if (gear.damage) urls.push(hero.packs[(gear.rank + 1)+'-wear']);
  }
  urls.forEach(preloadImage);
}

export const views = {
  HOME: 'home',
  PROFILE: 'profile',
  HERO: 'hero',
  STORY: 'story',
  BATTLE: 'battle',
  REPORT: 'report',
  RESULT: 'result',
  LEADERBOARD: 'leaderboard',
  ADMIN: 'admin',
};

function shuffledIndices(length) {
  const order = Array.from({ length }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }
  return order;
}

// UI state lives only for this run. The public entry has no persistence or
// event service dependencies. The optional event entry owns player identity.
export function useQuest(locale) {
  const [view, setView] = useState(views.HOME);
  const [selectedHero, setSelectedHero] = useState(null);
  const [levelIndex, setLevelIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [cards, setCards] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [review, setReview] = useState(null);
  const [difficulty, setDifficulty] = useState('normal');
  const [optionOrders, setOptionOrders] = useState({});

  const gear = useMemo(() => equipmentForRun(answers, review), [answers, review]);
  const complete = answers.length === 10 && gear.wrongCount === 0;
  const audio = useGameAudio(scoreFor(view, levelIndex+1, complete), view + '/' + levelIndex);
  const { playSfx } = audio;
  const reportCue = view === views.REPORT
    ? medalFor(awardFor(answers, Boolean(review)).id, selectedHero).sound : null;
  useEffect(() => {
    if (view === views.HERO) playSfx('card');
    if (view === views.BATTLE && levelIndex !== 9) {
      playSfx(levelIndex === 0 && !review ? 'choose-' + selectedHero : review ? 'repair' : 'card');
    }
    if (reportCue) playSfx(reportCue);
  }, [view, levelIndex, selectedHero, playSfx, review, reportCue]);

  const gameContent = useMemo(() => getGameContent(locale), [locale]);
  const { heroes, levels, storyBeats, uiCopy, damageStates } = gameContent;

  const hero = selectedHero ? heroes[selectedHero] : null;
  const baseCurrentLevel = levels[levelIndex];
  const currentLevel = useMemo(
    () => applyOptionOrder(baseCurrentLevel, optionOrders[baseCurrentLevel?.id]),
    [baseCurrentLevel, optionOrders],
  );
  const score = answers.filter((answer) => answer.correct).length * 10;
  useEffect(() => {
    const idleId = window.requestIdleCallback
      ? window.requestIdleCallback(() => preloadPhaserBattle(), { timeout: 3000 })
      : window.setTimeout(() => preloadPhaserBattle(), 1200);

    return () => {
      if (window.cancelIdleCallback && typeof idleId === 'number') {
        window.cancelIdleCallback(idleId);
        return;
      }
      window.clearTimeout(idleId);
    };
  }, []);

  useEffect(() => {
    if (window.scrollY) window.scrollTo(0, 0);
  }, [view, levelIndex]);

  useEffect(() => {
    if (!hero || view === views.HOME || view === views.PROFILE) return;
    preloadPhaserBattle();
    preloadBattleAssets(hero, levels, levelIndex, gear);
  }, [hero, levelIndex, levels, view, gear]);

  function resetRun() {
    setSelectedHero(null);
    setLevelIndex(0);
    setAnswers([]);
    setCards([]);
    setFeedback(null);
    setReview(null);
    setOptionOrders(difficulty === 'hard'
      ? Object.fromEntries(levels.map((level) => [level.id, shuffledIndices(level.options.length)]))
      : {});
  }

  function chooseHero(heroId) {
    audio.playSfx('click');
    setSelectedHero(heroId);
  }

  function answerQuestion(optionIndex) {
    if (feedback) return;
    const correct = optionIndex === currentLevel.answerIndex;
    const result = {
      levelId: currentLevel.id,
      correct,
      selected: optionIndex,
      selectedOptionId: currentLevel.optionIds?.[optionIndex],
      correctOptionId: currentLevel.optionIds?.[currentLevel.answerIndex],
      answeredAt: new Date().toISOString(),
    };
    setAnswers((previous) => [...previous, result]);
    setFeedback({ correct, optionIndex, before: gear });
    audio.playSfx('click');
    if (correct) setCards((previous) => [...previous, currentLevel.card]);
  }

  function continueAfterFeedback(onNext) {
    setFeedback(null);
    if (onNext) {
      onNext();
      return;
    }
    const next = nextPracticeIndex(answers);
    if (next < 0) {
      setView(views.REPORT);
    } else setLevelIndex(next);
  }

  function retryMissed() {
    const wins = keepWins(answers);
    setAnswers(wins);
    setReview(reviewBaseline(answers, review));
    setLevelIndex(nextPracticeIndex(wins));
    setView(views.BATTLE);
  }

  return {
    view, setView, answers, cards, hero, heroes, levels, currentLevel, score,
    levelIndex, setLevelIndex, feedback, difficulty, setDifficulty, storyBeats,
    uiCopy, damageStates, gear, audio, chooseHero, answerQuestion,
    continueAfterFeedback, resetRun, retryMissed, reviewed: Boolean(review),
  };
}
