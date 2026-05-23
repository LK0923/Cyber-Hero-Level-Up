import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';

export default function PhaserBattle({ hero, level, lastResult, damageStage = 0, player, uiCopy }) {
  const mountRef = useRef(null);
  const gameRef = useRef(null);
  const sceneRef = useRef(null);
  const [isPhaserReady, setIsPhaserReady] = useState(false);
  const locale = player?.locale || 'zh-TW';
  const tBattle = uiCopy?.battle || {};
  const battleCopy = {
    stage: tBattle.stageLabel ? tBattle.stageLabel.replace('{stage}', level.id) : (locale === 'en' ? `Stage ${level.id}` : (locale === 'th' ? `ด่านที่ ${level.id}` : (locale === 'id' ? `Tahap ${level.id}` : `第 ${level.id} 關`))),
    chooseSkill: tBattle.chooseSkillPrompt || (locale === 'en' ? 'Choose your security skill!' : (locale === 'th' ? 'เลือกทักษะความปลอดภัยของคุณ!' : (locale === 'id' ? 'Pilih keahlian keamanan Anda!' : '選擇你的資安技能！'))),
    correct: tBattle.correctImpact || tBattle.correctResult || (locale === 'en' ? 'Weak point hit! Boss defense broken' : (locale === 'th' ? 'โจมตีจุดอ่อน! แนวป้องกันบอสพังแล้ว' : (locale === 'id' ? 'Titik lemah terkena! Pertahanan Boss runtuh' : '命中弱點！Boss 防線崩壞'))),
    wrong: tBattle.wrongImpact || tBattle.wrongResult || (locale === 'en' ? 'Boss countered! Gear durability down' : (locale === 'th' ? 'บอสโต้กลับ! ความทนทานของอุปกรณ์ลดลง' : (locale === 'id' ? 'Boss menyerang balik! Daya tahan perlengkapan turun' : 'Boss 反擊！裝備耐久下降'))),
    aria: locale === 'en' ? 'Battle animation area' : (locale === 'th' ? 'พื้นที่แอนิเมชันการต่อสู้' : (locale === 'id' ? 'Area animasi pertempuran' : '戰鬥動畫區')),
  };

  useEffect(() => {
    if (!mountRef.current) return undefined;

    setIsPhaserReady(false);

    class BattleScene extends Phaser.Scene {
      constructor() {
        super('BattleScene');
      }

      preload() {
        this.load.image('hero', hero.art);
        this.load.image('heroAttack', hero.attackArt || hero.art);
        this.load.image('heroFailure', hero.failureArt || hero.art);
        this.load.image('boss', level.art);
        this.load.image('bossAttack', level.attackArt || level.art);
        this.load.image('bossDefeated', level.defeatedArt || level.art);
      }

      create() {
        sceneRef.current = this;
        const { width, height } = this.scale;

        this.add.rectangle(width / 2, height / 2, width, height, level.isFinalBoss ? 0x180417 : 0x11162e);
        this.add.circle(width * 0.82, height * 0.16, level.isFinalBoss ? 148 : 118, 0x7032c4, level.isFinalBoss ? 0.36 : 0.22);
        this.add.circle(width * 0.18, height * 0.78, 140, 0x29d3c2, 0.15);
        if (level.isFinalBoss) {
          this.add.circle(width * 0.74, height * 0.34, 124, 0xff3d71, 0.18);
        }

        this.heroSprite = this.add.image(width * 0.26, height * 0.64, 'hero');
        this.heroSprite.setDisplaySize(150, 150).setDepth(10);
        this.bossSprite = this.add.image(width * 0.74, height * 0.36, 'boss');
        this.bossSprite.setDisplaySize(level.isFinalBoss ? 188 : 156, level.isFinalBoss ? 188 : 156).setDepth(10);
        this.baseHeroState = {
          x: this.heroSprite.x,
          y: this.heroSprite.y,
          scaleX: this.heroSprite.scaleX,
          scaleY: this.heroSprite.scaleY,
        };
        this.baseBossState = {
          x: this.bossSprite.x,
          y: this.bossSprite.y,
          scaleX: this.bossSprite.scaleX,
          scaleY: this.bossSprite.scaleY,
        };
        this.fxLayer = this.add.container(0, 0).setDepth(30);

        this.add.text(width * 0.5, 18, battleCopy.stage, {
          color: '#f7f1dc',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: '700',
        }).setOrigin(0.5, 0).setDepth(40);

        this.statusText = this.add.text(width / 2, height - 34, battleCopy.chooseSkill, {
          color: '#ffffff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '15px',
          align: 'center',
        }).setOrigin(0.5).setDepth(40);

        this.tweens.add({
          targets: [this.heroSprite, this.bossSprite],
          y: '+=8',
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });

        if (level.isFinalBoss) {
          this.tweens.add({
            targets: this.bossSprite,
            scaleX: '+=0.06',
            scaleY: '+=0.06',
            duration: 780,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }

        setIsPhaserReady(true);
      }

      resetBattle() {
        if (!this.heroSprite || !this.bossSprite) return;
        this.tweens.killTweensOf(this.fxLayer?.getAll?.() || []);
        this.fxLayer?.removeAll(true);
        this.cameras.main.resetFX();
        this.tweens.killTweensOf([this.heroSprite, this.bossSprite]);
        this.heroSprite
          .setTexture('hero')
          .setAlpha(1)
          .setPosition(this.baseHeroState.x, this.baseHeroState.y)
          .setScale(this.baseHeroState.scaleX, this.baseHeroState.scaleY);
        this.bossSprite
          .setTexture('boss')
          .setAlpha(1)
          .setPosition(this.baseBossState.x, this.baseBossState.y)
          .setScale(this.baseBossState.scaleX, this.baseBossState.scaleY);
        this.statusText?.setText(battleCopy.chooseSkill);
        this.tweens.add({
          targets: [this.heroSprite, this.bossSprite],
          y: '+=8',
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });

        if (level.isFinalBoss) {
          this.tweens.add({
            targets: this.bossSprite,
            scaleX: '+=0.06',
            scaleY: '+=0.06',
            duration: 780,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      }

      playAnswer(result) {
        if (!this.heroSprite || !this.bossSprite) return;
        this.tweens.killTweensOf([this.heroSprite, this.bossSprite]);
        this.tweens.killTweensOf(this.fxLayer?.getAll?.() || []);
        this.fxLayer?.removeAll(true);

        if (result === 'correct') {
          this.statusText.setText(battleCopy.correct);
          this.heroSprite.setTexture('heroAttack');
          this.bossSprite.setTexture('bossDefeated');
          this.playHeroSkillFx();
          this.tweens.add({
            targets: this.heroSprite,
            x: '+=70',
            duration: 160,
            yoyo: true,
            ease: 'Power2',
          });
          this.tweens.add({
            targets: this.bossSprite,
            alpha: 0.35,
            scaleX: 0.88,
            scaleY: 0.88,
            duration: 120,
            yoyo: true,
            repeat: 2,
          });
          return;
        }

        this.statusText.setText(battleCopy.wrong);
        this.heroSprite.setTexture('heroFailure');
        this.bossSprite.setTexture('bossAttack');
        this.playBossCounterFx();
        this.cameras.main.shake(260, 0.012);
        this.tweens.add({
          targets: this.heroSprite,
          alpha: 0.92,
          x: '-=28',
          duration: 110,
          yoyo: true,
          repeat: 2,
        });
      }

      playHeroSkillFx() {
        const { width, height } = this.scale;
        const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0.72);
        const beam = this.add.rectangle(width * 0.52, height * 0.49, 220, 15, 0x69f7ff, 0.92)
          .setRotation(-0.36);
        const coreBeam = this.add.rectangle(width * 0.52, height * 0.49, 236, 5, 0xffffff, 0.95)
          .setRotation(-0.36);
        const ring = this.add.circle(width * 0.74, height * 0.36, 20, 0xffffff, 0)
          .setStrokeStyle(5, 0xffd84d, 0.95);
        const burst = this.add.star(width * 0.74, height * 0.36, 8, 18, 54, 0xffffff, 0.98);
        const particles = Array.from({ length: 16 }, (_, index) => {
          const angle = (Math.PI * 2 * index) / 16;
          const spark = this.add.star(width * 0.74, height * 0.36, 5, 3, 10, index % 2 ? 0x6ff7e5 : 0xffd84d, 0.95);
          const distance = 42 + (index % 4) * 12;
          this.tweens.add({
            targets: spark,
            x: spark.x + Math.cos(angle) * distance,
            y: spark.y + Math.sin(angle) * distance,
            alpha: 0,
            scale: 0.3,
            duration: 520,
            ease: 'Cubic.easeOut',
            onComplete: () => spark.destroy(),
          });
          return spark;
        });

        this.fxLayer.add([flash, beam, coreBeam, ring, burst, ...particles]);
        this.tweens.add({ targets: flash, alpha: 0, duration: 180, ease: 'Sine.easeOut', onComplete: () => flash.destroy() });
        this.tweens.add({ targets: [beam, coreBeam], scaleX: 0.18, alpha: 0, duration: 360, ease: 'Expo.easeOut', onComplete: () => [beam, coreBeam].forEach((item) => item.destroy()) });
        this.tweens.add({ targets: ring, radius: 88, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
        this.tweens.add({ targets: burst, scale: 1.55, angle: 24, alpha: 0, duration: 360, ease: 'Cubic.easeOut', onComplete: () => burst.destroy() });
        this.cameras.main.flash(180, 111, 247, 229, false);
      }

      playBossCounterFx() {
        const { width, height } = this.scale;
        const warningAura = this.add.circle(width * 0.74, height * 0.36, 70, 0xff3d71, 0.18)
          .setStrokeStyle(5, 0xffd84d, 0.78);
        const warning = this.add.circle(width * 0.74, height * 0.36, 48, 0xff3d71, 0.24)
          .setStrokeStyle(4, 0xffd84d, 0.82);
        const shock = this.add.rectangle(width * 0.5, height * 0.5, level.isFinalBoss ? 300 : 230, level.isFinalBoss ? 24 : 18, 0xff6b4a, 0.9)
          .setRotation(0.42);
        const coreShock = this.add.rectangle(width * 0.5, height * 0.5, level.isFinalBoss ? 306 : 236, 5, 0xfff1d6, 0.95)
          .setRotation(0.42);
        const slashA = this.add.rectangle(width * 0.31, height * 0.61, 118, 8, 0xfff1d6, 0.74)
          .setRotation(-0.82);
        const slashB = this.add.rectangle(width * 0.3, height * 0.65, 105, 7, 0xff6b4a, 0.72)
          .setRotation(-0.58);
        const impactRing = this.add.circle(width * 0.28, height * 0.64, 26, 0xffffff, 0)
          .setStrokeStyle(5, 0xffd84d, 0.82);
        const sparks = Array.from({ length: level.isFinalBoss ? 18 : 10 }, (_, index) => {
          const spark = this.add.rectangle(width * 0.29, height * 0.64, 7, 18, index % 2 ? 0xffd84d : 0xff6b4a, 0.9)
            .setRotation(index * 0.42);
          this.tweens.add({
            targets: spark,
            x: spark.x - 28 + (index % 5) * 13,
            y: spark.y - 42 + Math.floor(index / 5) * 34,
            alpha: 0,
            scaleY: 0.25,
            duration: 420,
            ease: 'Cubic.easeOut',
            onComplete: () => spark.destroy(),
          });
          return spark;
        });

        this.fxLayer.add([warningAura, warning, shock, coreShock, slashA, slashB, impactRing, ...sparks]);
        this.tweens.add({ targets: warningAura, scale: level.isFinalBoss ? 2.4 : 1.9, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => warningAura.destroy() });
        this.tweens.add({ targets: warning, scale: level.isFinalBoss ? 3 : 2.2, alpha: 0, duration: 460, ease: 'Cubic.easeOut', onComplete: () => warning.destroy() });
        this.tweens.add({ targets: [shock, coreShock], x: '-=116', alpha: 0, scaleX: 0.28, duration: 420, ease: 'Cubic.easeOut', onComplete: () => [shock, coreShock].forEach((item) => item.destroy()) });
        this.tweens.add({ targets: [slashA, slashB], x: '-=36', y: '+=16', alpha: 0, scaleX: 0.25, duration: 360, ease: 'Cubic.easeOut', onComplete: () => [slashA, slashB].forEach((item) => item.destroy()) });
        this.tweens.add({ targets: impactRing, radius: 72, alpha: 0, duration: 440, ease: 'Cubic.easeOut', onComplete: () => impactRing.destroy() });
        if (level.isFinalBoss) {
          this.cameras.main.flash(220, 255, 61, 113, false);
        }
      }
    }

    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      parent: mountRef.current,
      width: 360,
      height: 290,
      transparent: true,
      sound: {
        noAudio: true
      },
      scene: BattleScene,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, [battleCopy.chooseSkill, battleCopy.correct, battleCopy.stage, battleCopy.wrong, hero, level]);

  useEffect(() => {
    if (!sceneRef.current) return;
    if (lastResult && sceneRef.current.playAnswer) {
      sceneRef.current.playAnswer(lastResult);
      return;
    }
    sceneRef.current.resetBattle?.();
  }, [lastResult]);

  return (
    <div
      ref={mountRef}
      className={`battle-canvas battle-damage-${damageStage} ${level.isFinalBoss ? 'battle-final-boss' : ''} ${lastResult ? `battle-${lastResult}` : ''}`}
      aria-label={battleCopy.aria}
    >
      {!isPhaserReady && (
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
        </div>
      )}
      <span className="battle-stage-label" style={{ zIndex: 10 }}>{battleCopy.stage}</span>
      <span className="battle-status-label" style={{ zIndex: 10 }}>
        {lastResult === 'correct'
          ? battleCopy.correct
          : lastResult === 'wrong'
            ? battleCopy.wrong
            : battleCopy.chooseSkill}
      </span>
    </div>
  );
}
