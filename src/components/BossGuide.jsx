import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { getGameContent } from '../data/gameContent.js';
import { gearCopy } from '../data/gearCopy.js';
import { combatSound } from '../data/combatSounds.js';
import { Figure } from './Equipment.jsx';

const PreviewBattle = lazy(() => import('./PhaserBattle.jsx'));

// Only mount a scene while the guide is open. Its local equipment and turns
// never enter the scoring, streak, practice or save paths in App.
export function BossGuide({ locale, onSfx, hero, gear }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const m = gearCopy(locale);
  return <>
    <button className="open-guide" type="button" aria-haspopup="dialog" onClick={() => {
      setOpen(true);
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    }}>
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>
        <path d="M5 9q2-.4 4 .4M5 13q2-.4 4 .4M15 9.4q2-.8 4-.4M15 13.4q2-.8 4-.4"/>
      </svg>
      {m.guide}
    </button>
    <dialog className="armory boss-guide" ref={dialog} aria-label={m.guide} onClose={() => setOpen(false)}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="armory-body">
        <header>
          <h2>{m.guide}</h2>
          <button type="button" aria-label={m.close} onClick={() => dialog.current.close()}>×</button>
        </header>
        {open && <Training locale={locale} onSfx={onSfx} worn={gear} selected={hero?.id} />}
      </div>
    </dialog>
  </>;
}

function Training({ locale, onSfx, worn, selected }) {
  const { heroes, levels } = useMemo(() => getGameContent(locale), [locale]);
  const m = gearCopy(locale);
  const [heroId, setHeroId] = useState(selected || 'male');
  const [rank, setRank] = useState(worn?.rank || 1);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [line, setLine] = useState(null);
  const reset = useCallback(() => setFeedback(null), []);
  const level = levels[index];
  const hero = heroes[heroId];
  const gear = useMemo(() => ({
    rank, streak: 0, damage: selected === heroId && worn?.rank === rank ? worn.damage : 0,
  }), [rank, selected, heroId, worn]);

  function play(correct) {
    if (feedback) return;
    onSfx(combatSound(level.id, heroId, correct));
    setFeedback({ correct });
    setLine(correct ? level.defeatedLine : level.attackLine);
  }

  function switchActor() {
    reset();
    setLine(null);
  }

  return <>
    <div className={`guide-scene mission mission-${level.id}`} data-hero={heroId} data-rank={rank}>
      <Suspense fallback={<div className="battle-canvas"><Figure src={level.art} className="standby-boss"/></div>}>
        <PreviewBattle key={level.id + heroId + rank} level={level} hero={hero} before={gear} gear={gear}
          feedback={feedback} locale={locale} onSfx={onSfx} onPreviewEnd={reset} />
      </Suspense>
    </div>
    <div className="guide-line" aria-live="polite">
      <strong>{String(level.id).padStart(2, '0')} · {level.boss}</strong>
      <p>{line || level.bossLine}</p>
    </div>
    <div className="guide-cast">
      <select value={heroId} aria-label={m.hero} onChange={event => { switchActor(); setHeroId(event.target.value); }}>
        {Object.values(heroes).map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
      </select>
      <select value={rank} aria-label={m.title} onChange={event => { switchActor(); setRank(Number(event.target.value)); }}>
        {m[heroId].map((name,i) => <option key={name} value={i+1}>Lv.{i+1} · {name}</option>)}
      </select>
    </div>
    <div className="guide-actions">
      <button type="button" disabled={!!feedback} onClick={() => play(true)}>▶ {m[heroId+'Skills'][rank-1]}</button>
      <button type="button" disabled={!!feedback} onClick={() => play(false)}>▶ {m.counters[index]}</button>
    </div>
    <div className="guide-roster">
      {levels.map((item,i) => <button type="button" key={item.id}
        aria-label={item.boss} aria-pressed={i===index} onClick={() => {
          if (index === i) return;
          switchActor();
          setIndex(i);
        }}>
        <Figure src={item.art} />
        <span>{item.id}</span>
      </button>)}
    </div>
    <p className="guide-hint">{m.demo}</p>
  </>;
}
