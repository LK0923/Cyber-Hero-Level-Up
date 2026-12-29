import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { armorPose, MAX_RANK, STREAK_SIZE } from '../data/equipment.js';
import { gearCopy } from '../data/gearCopy.js';
import { Figure, HeroFigure } from './Equipment.jsx';
import { createBattleScene } from './combatScene.js';

export default function PhaserBattle({ hero, level, before, gear, feedback, locale, onSfx, onPreviewEnd }) {
  const mount = useRef(null);
  const [scene, setScene] = useState(null);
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
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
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
      scene.resolveTurn(feedback.correct, gear, () => onSfx('forge', gear.rank), onPreviewEnd);
    } else if (failed && onPreviewEnd) {
      const id = setTimeout(onPreviewEnd, 1300);
      return () => clearTimeout(id);
    }
  }, [scene, feedback, gear, failed, onSfx, onPreviewEnd]);

  const label = !feedback ? level.boss : !feedback.correct
    ? copy.counters[level.id-1]
    : copy[hero.id+'Skills'][before.rank-1];
  const pose = armorPose(gear);

  return (
    <div className={`battle-canvas battle-${action} ${promoted ? 'promoting' : ''}`}
      data-pose={pose.pack + ':' + pose.frame} data-enemy={level.id}>
      <div className="battle-mount" ref={mount} hidden={failed} aria-hidden="true" />
      {(!scene || failed) && <>
        <HeroFigure hero={hero} gear={gear} className="standby-hero" />
        <Figure src={level.art} frame={feedback ? (feedback.correct ? 3 : 2) : 0} label={level.boss} className="standby-boss"/>
      </>}
      <span className="battle-status-label" key={action}>{label}</span>
      {promoted && <div className="ascension" aria-hidden="true">
        <span>{copy.upgrade}</span><strong>Lv.{gear.rank}</strong>
      </div>}
    </div>
  );
}
