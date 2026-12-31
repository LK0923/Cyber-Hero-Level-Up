import { armorPose } from '../data/equipment.js';
import { combatSound } from '../data/combatSounds.js';
import { turnPlan } from '../data/rewards.js';
import { bossStrike, heroStrike, forge, impact, smoke, sealCore, shatterCore, claimCard } from './combatEffects.js';

// All animation events live on the scene clock, so backgrounding or leaving
// the stage cannot dispatch the old hit or promotion into another encounter.
const HERO = {x: 178, y: 276};
const ENEMY = {x: 535, y: 180};
const FRAME = 448;

export function createBattleScene(Phaser, { heroId, stage, textures, entry, ready, fail }) {
  const mage = heroId === 'female';
  const final = stage === 10;
  const bossSize = final ? 346 : 313;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return class BattleScene extends Phaser.Scene {
    constructor() {
      super('Encounter');
    }

    preload() {
      this.load.once('loaderror', fail);
      for (const [key, src] of Object.entries(textures)) {
        this.load.spritesheet(key, src, { frameWidth: FRAME, frameHeight: FRAME });
      }
    }

    create() {
      if (Object.keys(textures).some(key => !this.textures.exists(key))) {
        fail();
        return;
      }
      const heroColor = mage ? 0xf5a2ff : 0x6fe8ff;
      this.pad(HERO.x, 422, heroColor);
      this.pad(ENEMY.x, final ? 338 : 318, final ? 0xff686f : 0xd9b2ff);
      this.player = this.add.image(HERO.x, HERO.y, 'idle').setDepth(10);
      this.enemy = this.add.image(ENEMY.x, ENEMY.y, 'boss', 0).setDisplaySize(bossSize,bossSize).setDepth(8);
      this.wear(entry);
      if (!reduced) {
        this.tweens.add({ targets:this.player, y: HERO.y - 6, yoyo:true, repeat:-1, duration:1080, ease:'Sine.easeInOut' });
        this.tweens.add({ targets:this.enemy, y: ENEMY.y - (final ? 5 : 10), yoyo:true, repeat:-1, duration:860, ease:'Sine.easeInOut' });
      }
      // The loader can finish before the canvas has painted either sprite.
      this.events.once(Phaser.Scenes.Events.RENDER, () => ready(this));
    }

    pad(x, y, color) {
      this.add.ellipse(x,y,252,40,0x020523,0.56);
      this.add.ellipse(x,y,238,31,color,0.1).setStrokeStyle(2,color,0.65);
      this.add.ellipse(x,y-1,204,22,color,0.07).setStrokeStyle(2,color,0.32);
    }

    wear(gear) {
      const pose = armorPose(gear);
      this.player.setTexture(pose.pack,pose.frame).setFlipX(mage)
        .setPosition(HERO.x,HERO.y).setAlpha(1).setDisplaySize(318,318);
      this.game.canvas.dataset.equipped = pose.pack + ':' + pose.frame;
      if (gear.damage === 4 && !reduced && !this.smoking) {
        this.smoking = true;
        this.time.addEvent({ delay: 440, loop: true, callback: () => smoke(this, this.player) });
      }
    }

    pose(frame) {
      this.player.setTexture('moves',frame).setFlipX(false).setDisplaySize(330,330);
    }

    resolveTurn(correct, gear, sound, phase, onPreviewEnd) {
      if (this.resolved) return;
      this.resolved = true;
      phase('cast');
      sound(combatSound(stage,heroId,correct),entry.rank);
      const preview = Boolean(onPreviewEnd);
      const promoted = gear.rank > entry.rank;
      const plan = turnPlan(stage,correct,promoted,preview);
      this.tweens.killTweensOf([this.player,this.enemy]);
      this.enemy.setPosition(ENEMY.x,ENEMY.y);
      this.player.setPosition(HERO.x,HERO.y);
      if (onPreviewEnd) {
        // Slow the guide slightly so the wind-up and the impact are readable.
        this.time.timeScale = this.tweens.timeScale = .76;
        this.time.delayedCall(final && correct ? 2000 : 1500, () => {
          this.resolved = false;
          this.wear(entry);
          this.enemy.setFrame(0).setAlpha(1).setPosition(ENEMY.x, ENEMY.y);
          phase('idle');
          onPreviewEnd();
        });
      }
      if (reduced) {
        this.enemy.setFrame(correct ? 3 : 2);
        if (onPreviewEnd && correct) {
          this.pose(1);
          return;
        }
        if (promoted) sound('forge',gear.rank);
        if (!correct) sound('armor',gear.damage);
        if (final && correct) this.enemy.setAlpha(0);
        if (!preview && correct) phase('loot');
        this.wear(gear);
        return;
      }
      if (!correct) {
        this.counter(gear,sound);
        return;
      }
      this.attack();
      if (final) {
        this.time.delayedCall(310, () => sealCore(this, ENEMY, mage));
        this.time.delayedCall(plan.shatter ?? 850, () => {
          sound('shatter');
          phase('shatter');
          shatterCore(this, ENEMY, mage);
        });
      }
      this.time.delayedCall(590, () => {
        if (entry.damage || (promoted && !final)) this.wear(entry);
        else this.pose(3);
      });
      if (preview) return;

      if (plan.forge) {
        this.time.delayedCall(plan.forge, () => {
          this.wear(entry);
          this.enemy.setAlpha(final ? 0 : .3);
          sound('forge',gear.rank);
          phase('forge');
          forge(this,gear,mage,() => this.wear(gear));
        });
      }
      this.time.delayedCall(plan.loot, () => {
        if (promoted || gear.damage) this.wear(gear);
        phase('loot');
        sound('loot-'+heroId,gear.rank);
        claimCard(this,gear,mage);
        if (!final) this.tweens.add({targets:this.enemy, alpha:.12, duration:320});
        this.time.delayedCall(1150, () => {
          this.wear(gear);
          phase('earned');
        });
      });
    }

    attack() {
      this.pose(0);
      this.tweens.add({targets:this.player, x:160, y:292, duration:135, ease:'Quad.easeOut'});
      this.time.delayedCall(140, () => {
        this.pose(1);
        this.tweens.add({targets:this.player, x:mage ? 207 : 340, y:mage ? 234 : 202, duration:155, ease:'Cubic.easeOut'});
        heroStrike(this, mage, entry.rank);
      });
      this.time.delayedCall(310, () => {
        this.enemy.setFrame(3);
        impact(this, ENEMY.x-42, ENEMY.y, mage ? 0xfca9ff : 0x9cfaff);
        this.tweens.add({ targets:this.enemy, x:ENEMY.x+24, y:ENEMY.y+12,
          duration:105, yoyo:true, ease:'Cubic.easeOut' });
        this.tweens.add({targets:this.enemy, alpha:0.76, duration:360});
      });
      this.time.delayedCall(405, () => {
        this.tweens.add({targets:this.player,x:HERO.x,y:HERO.y,duration:180,ease:'Cubic.easeOut'});
      });
    }

    counter(gear,sound) {
      this.enemy.setFrame(1);
      this.tweens.add({targets:this.enemy, x:ENEMY.x+10,y:ENEMY.y-11,duration:160,ease:'Quad.easeOut'});
      this.time.delayedCall(165, () => {
        this.enemy.setFrame(2);
        const rush = [2,3,5,8,10].includes(stage);
        this.tweens.add({targets:this.enemy,x:rush ? 395 : 495,y:rush ? 223 : 188,duration:185,ease:'Cubic.easeIn'});
        bossStrike(this,stage);
      });
      this.time.delayedCall(375, () => {
        sound('armor',gear.damage);
        this.pose(2);
        impact(this, HERO.x+48,HERO.y,0xff8e62);
        this.cameras.main.shake(120,0.005);
        this.tweens.add({targets:this.player,x:HERO.x-25,y:HERO.y+10,duration:115,yoyo:true,ease:'Quad.easeOut'});
        this.tweens.add({targets:this.enemy,x:ENEMY.x,y:ENEMY.y,duration:220,delay:100,ease:'Quad.easeOut'});
      });
      this.time.delayedCall(780, () => {
        this.enemy.setFrame(0);
        this.wear(gear);
      });
    }
  };
}
