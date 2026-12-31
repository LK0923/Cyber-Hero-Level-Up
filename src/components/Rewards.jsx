import { useRef, useState } from 'react';
import { GearPanel, HeroFigure } from './Equipment.jsx';
import { BossGuide } from './BossGuide.jsx';
import { HomeButton, SoundControls, Sheet } from './GameControls.jsx';
import { awardFor, medalFor } from '../data/rewards.js';
import { missionCopy } from '../data/mission.js';
import { gearCopy } from '../data/gearCopy.js';

function Motes({ count = 12 }) {
  return <span className="motes" aria-hidden="true">
    {Array.from({length:count},(_,i) =>
      <i key={i} style={{'--i':i, '--a':i*360/count+'deg', '--reach':(i%3+3)*11+'%'}}/>)}
  </span>;
}

function Prize({ hero, award, gear, m, onSfx }) {
  const [replay,setReplay] = useState(0);
  const medal = medalFor(award.id, hero.id);
  return <button className="prize" type="button" aria-label={m[award.id] + ' · ' + m.replay}
    data-hero={hero.id} data-rank={gear.rank} data-damage={gear.damage} data-award={award.id}
    onClick={() => { setReplay(n=>n+1); onSfx(medal.sound); }}>
    <span key={replay} className="ceremony">
      <span className="rays"/>
      <span className="podium"/>
      <span className="award-hero">
        <HeroFigure hero={hero} gear={gear} victory={award.complete} />
        <Motes count={gear.rank * 3 + 5}/>
      </span>
      <span className="award-token">
        <span className="medal" data-frame={medal.frame} aria-hidden="true" style={{backgroundPosition:medal.position}}/>
        <strong>{m[award.id]}</strong>
      </span>
    </span>
    <svg className="reward-repeat" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 11a8 8 0 1 1 2 6M4 4v7h7" />
    </svg>
  </button>;
}

export function PracticeReport({ audio, onSfx, gear, states, levels, hero, answers, reviewed, locale, onRetry, onReplay, replayLabel, onExit }) {
  const m = missionCopy(locale);
  const award = awardFor(answers,reviewed);
  const { cleared, complete } = award;
  const dialog = useRef(null);
  const [card, setCard] = useState(null);
  const g = gearCopy(locale);
  const line = award.id === 'perfect' ? m.triumph : complete ? m.comeback : award.bossDown ? m.fallen : m.rally;
  return <section className="screen night-report" lang={locale}>
    <header className="play-head">
      <HomeButton locale={locale} onExit={onExit} />
      <h2>{m.report} <b>{cleared.size}/10</b></h2>
      <SoundControls audio={audio} locale={locale}/>
    </header>
    <div className="award-stack">
      <Prize hero={hero} award={award} gear={gear} m={m} onSfx={onSfx}/>
      <GearPanel onSfx={onSfx} gear={gear} hero={hero} states={states} locale={locale} remaining={0} summary />
    </div>
    <div className="collection">
      <p className="outcome">{line}</p>
      <div className="album-label">
        <strong>{m.collect}</strong><span>{m.tapCards}</span>
        <BossGuide locale={locale} hero={hero} gear={gear} onSfx={onSfx}/>
      </div>
      <div className="album">
        {levels.map(level => {
          const won = cleared.has(level.id);
          return <button className={won ? 'won' : 'missed'} type="button" key={level.id}
            aria-label={level.id + ' · ' + (won ? level.card.name : level.title + ' · ' + m.wrong)}
            aria-haspopup="dialog" onClick={() => {
              onSfx('card'); setCard(level); dialog.current.showModal(); dialog.current.scrollTop=0;
            }}>
            {won && <img data-skill={level.id} src={level.card.artByHero[hero.id]} alt=""/>}
            <b>{won ? level.id : '?'}</b>
            {!won && <small>{String(level.id).padStart(2,'0')}</small>}
          </button>;
        })}
      </div>
      <footer className="report-buttons">
        <button className={complete ? 'primary-button' : 'ghost-button'} onClick={onReplay}>{replayLabel || m.retry}</button>
        {!complete && <button className="primary-button review" onClick={onRetry}>{m.review} · {answers.length-cleared.size}</button>}
      </footer>
    </div>
    <Sheet dialog={dialog} title={card?.title || m.collect} locale={locale} className="card-detail">
      {card && <>
        {cleared.has(card.id) && <img data-skill={card.id} src={card.card.artByHero[hero.id]} alt=""/>}
        <h3>{cleared.has(card.id) ? card.card.name : card.question}</h3>
        <p>{card.card.concept}</p>
        <p>{card.explanation}</p>
        {!cleared.has(card.id) && <p>{g.review}</p>}
      </>}
    </Sheet>
  </section>;
}
