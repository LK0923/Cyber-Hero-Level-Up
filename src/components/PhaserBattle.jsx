import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { armorPose, MAX_RANK, STREAK_SIZE } from '../data/equipment.js';
import { combatSound } from '../data/combatSounds.js';
import { missionCopy } from '../data/mission.js';
import { gearCopy } from '../data/gearCopy.js';
import { Figure, HeroFigure } from './Equipment.jsx';
import { createBattleScene } from './combatScene.js';

export default function PhaserBattle({ hero, level, before, gear, feedback, locale, onSfx, onPreviewEnd, onReplay }) {
  const mount = useRef(null);
  const [scene, setScene] = useState(null);
  const [phase, setPhase] = useState('idle');
  const m = missionCopy(locale);
  const final = level.isFinalBoss;
  const [failed, setFailed] = useState(false);
  const copy = gearCopy(locale);
  const promoted = gear.rank > before.rank;
  const action = feedback?.correct ? 'correct' : feedback ? 'wrong' : 'idle';
  const { rank, damage, streak } = before;
  const canUpgrade = rank < MAX_RANK && streak % STREAK_SIZE === STREAK_SIZE - 1;

  // Entry equipment is immutable for this encounter. A hit or promotion changes
  // the pose inside the existing scene, never rebuilding the game mid-strike.
  useEffect(() => {
    let live = true;
    const textures = {
      idle: hero.packs.idle,
      boss: level.art,
      moves: hero.packs[rank + '-moves'],
      [rank + '-wear']: hero.packs[rank + '-wear'],
    };
    if (canUpgrade && damage) textures[(rank+1) + '-wear'] = hero.packs[(rank+1) + '-wear'];
    const Scene = createBattleScene(Phaser, {
      heroId: hero.id, stage: level.id, textures, entry: {rank,damage},
      ready: active => { if (live) setScene(active); },
      fail: () => { if (live) setFailed(true); },
    });
    // Skip abandoned mounts. Canvas 2D avoids allocating a WebGL context for
    // each round. Direct image loads reuse the WebP images prewarmed by React.
    let game;
    const start = requestAnimationFrame(() => {
      game = new Phaser.Game({
        type: Phaser.CANVAS, parent: mount.current, width: 720, height: 460, banner: false,
        transparent: true, audio: { noAudio: true }, scene: Scene,
        loader: { imageLoadType: 'HTMLImageElement' },
        input: { keyboard: false, mouse: false, touch: false, gamepad: false },
        render: { antialias: true, roundPixels: true },
        scale: { mode: Phaser.Scale.NONE },
      });
    });
    return () => {
      live = false;
      cancelAnimationFrame(start);
      game?.destroy(true);
    };
  }, [hero, level, rank, damage, canUpgrade]);

  useEffect(() => {
    if (!feedback) return;
    if (!failed && scene) {
      scene.resolveTurn(feedback.correct, gear, onSfx, setPhase, onPreviewEnd);
    } else if (failed) {
      onSfx(promoted ? 'forge' : combatSound(level.id,hero.id,feedback.correct),gear.rank);
      if (!onPreviewEnd) return;
      const id = setTimeout(onPreviewEnd, 1300);
      return () => clearTimeout(id);
    }
  }, [scene, feedback, gear, failed, onSfx, onPreviewEnd, promoted, hero.id, level.id]);

  const label = !feedback ? level.boss : !feedback.correct
    ? copy.counters[level.id-1]
    : copy[hero.id+'Skills'][before.rank-1];
  const pose = armorPose(gear);
  const standby = !feedback || !scene || failed;
  const collected = phase === 'loot' || phase === 'earned';

  return (
    <div className={`battle-canvas battle-${action} ${promoted ? 'promoting' : ''}`}
      data-phase={collected ? 'loot' : phase} data-pose={pose.pack + ':' + pose.frame} data-enemy={level.id}>
      <div className="battle-mount" ref={mount} style={{ visibility: standby ? 'hidden' : 'visible' }} aria-hidden="true" />
      {standby && <div className="battle-standby">
        <HeroFigure hero={hero} gear={failed ? gear : before} className="standby-hero" />
        <Figure src={level.art} frame={failed && feedback ? (feedback.correct ? 3 : 2) : 0} label={level.boss} className="standby-boss"/>
      </div>}
      <span className="battle-status-label" key={action+(collected ? 'loot' : phase)}>
        {collected ? level.card.rarity + ' ✦ ' + (gear.damage ? m.recover : m.bonus) : label}
      </span>
      {final && phase !== 'shatter' && <span className="core-tag">{phase === 'forge' || collected ? m.clear : m.final}</span>}
      {phase === 'earned' && onReplay &&
        <button className="replay-turn circle-button" type="button" onClick={onReplay}
          aria-label={m.replay} title={m.replay}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/></svg>
        </button>}
      {phase==='shatter' && <div className="core-fallen" aria-hidden="true">
        <span>✦</span><strong>{m.clear}</strong>
      </div>}
      {(phase==='forge' || (failed && promoted)) && <div className="ascension" aria-hidden="true">
        <span>{copy.upgrade}</span><strong>Lv.{gear.rank}</strong>
        <b>{copy[hero.id][gear.rank-1]}</b>
      </div>}
      {collected && <div className="card-flight" aria-hidden="true">
        <img data-skill={level.id} src={level.card.artByHero[hero.id]} alt=""/>
        <i/>
      </div>}
    </div>
  );
}
