import { useRef, useState } from 'react';
import { armorPose, MAX_RANK, STREAK_SIZE } from '../data/equipment.js';
import { gearCopy } from '../data/gearCopy.js';

export function Figure({ src, frame = 0, label, className = '', flip = false }) {
  return (
    <span
      className={`forge-sprite ${className}`}
      data-frame={frame}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        backgroundImage: `url("${src}")`,
        backgroundPosition: `${frame % 2 * 100}% ${Math.floor(frame / 2) * 100}%`,
        transform: flip ? 'scaleX(-1)' : undefined,
      }}
    />
  );
}

export function HeroFigure({ hero, gear, victory = false, className = '' }) {
  const { pack, frame } = victory && !gear.damage
    ? { pack: gear.rank + '-moves', frame: 3 }
    : armorPose(gear);
  return (
    <Figure src={hero.packs[pack]} frame={frame} label={hero.name} className={className}
      flip={hero.id === 'female' && !pack.endsWith('moves')} />
  );
}

function Charge({ gear, promoted }) {
  const charged = promoted || gear.rank === MAX_RANK ? STREAK_SIZE : gear.streak % STREAK_SIZE;
  return (
    <span className="charge" aria-hidden="true">
      {Array.from({ length: STREAK_SIZE }, (_, i) => <i key={i} className={i < charged ? 'charged' : ''} />)}
    </span>
  );
}

function ArmorIcon() {
  return <svg viewBox="0 0 32 32" className="armor-icon" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="m3 8 9-4 4 4 4-4 9 4-2 8-3-1v11l-8 3-8-3V15l-3 1Z" fill="currentColor" fillOpacity=".14"/>
    <path d="m8 9 8 6 8-6M8 17l8 5 8-5M16 15v14"/>
  </svg>;
}

export function GearPanel({ hero, locale, gear, states, onSfx, remaining = Infinity, promoted = false, preview = false, summary = false }) {
  const m = gearCopy(locale);
  const dialog = useRef(null);
  const [condition, setCondition] = useState(false);
  const [page, setPage] = useState(gear.rank);
  const [demo, setDemo] = useState({ key: 0, mode: '' });
  const equipped = page === gear.rank;
  const current = states[gear.damage];
  const tierName = m[hero.id][gear.rank - 1];
  const needed = STREAK_SIZE - gear.streak % STREAK_SIZE;
  const progress = gear.rank === MAX_RANK ? m.max : remaining < needed ? m.held : m.next.replace('{n}', needed);
  function previewAction(mode, rank) {
    setPage(rank);
    setDemo(previous => ({ key: previous.key+1, mode }));
    if (!mode) onSfx?.('click');
    if (mode) {
      dialog.current.scrollTop = 0;
      onSfx?.(mode === 'reforge' ? 'forge' : hero.id === 'male' ? 'blade' : 'wand', rank);
    }
  }

  function open() {
    setCondition(false);
    previewAction('', gear.rank);
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  return <>
    {preview ? <button className="preview-gear" type="button" aria-haspopup="dialog" onClick={open}>
      <ArmorIcon/>{m.preview}
    </button> :
      <button type="button"
        className={`gear-readout ${promoted ? 'just-forged' : ''} ${summary ? 'gear-summary' : ''}`}
        data-hero={hero.id} data-rank={gear.rank} data-damage={gear.damage} data-streak={gear.streak}
        onClick={open} aria-haspopup="dialog">
        {summary ? <HeroFigure hero={hero} gear={gear} className="summary-sprite" /> : <ArmorIcon/>}
        <span className="gear-title">
          <strong>Lv.{gear.rank} · {tierName}</strong>
          <small>{summary ? `${m.damage} ${gear.damage}/4 · ${current.label}` : promoted ? m.upgrade : progress}</small>
        </span>
        <span className="gear-charge">
          <span>{m.combo} ×{gear.streak}</span>
          <Charge gear={gear} promoted={promoted}/>
        </span>
        <span className="gear-arrow" aria-hidden="true">›</span>
      </button>
    }
    <dialog ref={dialog} className="armory loadout" data-hero={hero.id} aria-label={m.title} data-rank={condition ? gear.rank : page}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="armory-body">
        <header>
          <h2>{hero.name} · {m.title}</h2>
          <button type="button" aria-label={m.close} onClick={() => dialog.current.close()}>×</button>
        </header>
        <div className="gear-tabs" role="group" aria-label={m.title}>
          <button type="button" aria-pressed={!condition} onClick={() => {
            setCondition(false);
            previewAction('', page);
          }}>{m.preview}</button>
          <button type="button" aria-pressed={condition} onClick={() => {
            setCondition(true);
            onSfx?.('click');
          }}>{m.damage} {gear.damage}/4</button>
        </div>
        {condition ? <section className="integrity">
          <div className="wear-check">
            <HeroFigure hero={hero} gear={gear}/>
            <div>
              <h3>{current.label}</h3>
              <p>{m.misses} ×{gear.wrongCount} · {current.detail}</p>
            </div>
          </div>
          <div className="wear-steps">
            {states.map(state => <span key={state.stage} className={state.stage === gear.damage ? 'present' : ''}>
              <strong>{state.minWrong === state.maxWrong ? state.minWrong : state.minWrong+'–'+state.maxWrong}</strong>
              <small>{state.label}</small>
            </span>)}
          </div>
          <p>{m.condition}</p>
          <p>{m.rule}</p>
        </section> : <div className="outfit">
          <div className={`gear-stage ${demo.mode}`} key={demo.key}>
            <span className="forge-ring" aria-hidden="true" />
            {demo.mode === 'reforge' && <HeroFigure hero={hero} gear={{ ...gear, rank: page-1 }} className="previous-model" />}
            {demo.mode === 'technique' && <>
              <Figure src={hero.packs[page+'-moves']} frame={0} className="windup-model" />
              <Figure src={hero.packs[page+'-moves']} frame={1} className="strike-model" />
            </>}
            <HeroFigure hero={hero} gear={equipped ? gear : { rank: page, damage: 0 }} className="gear-model" />
            <span className="gear-tag">{equipped ? m.worn : page > gear.rank ? m.locked : m.owned}</span>
          </div>
          <div className="gear-profile">
            <h3>Lv.{page} · {m[hero.id][page-1]}</h3>
            <button type="button" className="try-skill" onClick={() => previewAction('technique', page)}>
              <span aria-hidden="true">▶</span> {m.technique} · {m[hero.id+'Skills'][page-1]}
            </button>
          </div>
          <div className="tier-picker">
            {m[hero.id].map((name, index) => (
              <button type="button" key={name} data-rank={index+1} aria-pressed={page === index+1}
                aria-label={`Lv.${index+1} ${name}`} onClick={() => previewAction('', index+1)}>
                <Figure src={hero.packs.idle} frame={index} flip={hero.id === 'female'}/>
                <span>{gear.rank === index+1 ? '✓ ' : ''}Lv.{index+1}</span>
              </button>
            ))}
          </div>
          <div className="armory-progress">
            <strong>{m.combo} ×{gear.streak} <Charge gear={gear} promoted={promoted}/></strong>
            <span>{promoted ? m.upgrade + " · Lv." + gear.rank : progress}</span>
          </div>
          {!preview && gear.rank > 1 && <button type="button" className="replay-gear" onClick={() => previewAction('reforge', gear.rank)}>{m.again}</button>}
        </div>}
      </div>
    </dialog>
  </>;
}
