import { useRef } from 'react';
import { gearCopy } from '../data/gearCopy.js';
import { missionCopy } from '../data/mission.js';

export function HomeButton({ locale, onExit }) {
  if (!onExit) return null;
  const m = missionCopy(locale);
  return <button className="demo-back circle-button" type="button" onClick={onExit} aria-label={m.home} title={m.home}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 11 12 3l10 8M5 9v11h5v-6h4v6h5V9"/>
    </svg>
  </button>;
}

export function Sheet({ title, locale, dialog, className = '', children }) {
  return <dialog ref={dialog} className={'armory info-sheet ' + className} aria-label={title}
    onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
    <div className="armory-body">
      <header>
        <h2>{title}</h2>
        <button type="button" aria-label={gearCopy(locale).close} onClick={() => dialog.current.close()}>×</button>
      </header>
      {children}
    </div>
  </dialog>;
}

export function SoundControls({ audio, locale, home = false }) {
  const dialog = useRef(null);
  const m = missionCopy(locale);
  const audible = audio.audioEnabled && ((audio.musicEnabled && audio.musicLevel > 0) || (audio.sfxEnabled && audio.sfxLevel > 0));
  function unmute() {
    const patch = {audioEnabled:true};
    if (!(audio.sfxEnabled && audio.sfxLevel || audio.musicEnabled && audio.musicLevel)) {
      Object.assign(patch, {sfxEnabled:true, musicEnabled:true, sfxLevel:audio.sfxLevel || .91, musicLevel:audio.musicLevel || .66});
    }
    return patch;
  }
  return <>
    <button type="button" className={`sound-open circle-button ${home ? 'home-audio-button' : ''} ${audible ? 'is-on' : 'is-off'}`}
      aria-label={m.volume} aria-haspopup="dialog" title={m.volume}
      onClick={() => { audio.playSfx('click'); dialog.current.showModal(); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4Z" />
        {audible ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9 5 6m0-6-5 6" />}
      </svg>
    </button>
    <Sheet dialog={dialog} title={m.volume} locale={locale} className="mixer">
      <label className="master-control">{m.audio}
        <input type="checkbox" role="switch" checked={audible} onChange={() => audio.adjust(audible ? {audioEnabled:false} : unmute())} />
      </label>
      {['music','sfx'].map(bus => {
        const label = bus === 'music' ? m.music : m.effects;
        const enabled = bus+'Enabled', volume = bus+'Level';
        const active = audio.audioEnabled && audio[enabled] && audio[volume] > 0;
        const value = Math.round(100 * audio[volume]);
        const exclusive = !audio.audioEnabled ? { [bus === 'music' ? 'sfxEnabled' : 'musicEnabled']:false } : {};
        return <div key={bus} className="mix-bus">
          <label>
            <input type="checkbox" checked={active} onChange={() => {
              audio.adjust({ ...exclusive, audioEnabled:true, [enabled]:!active, [volume]:audio[volume] || .7 });
              if (!active && bus === 'sfx') audio.playSfx('card');
            }}/>
            {label}
          </label>
          <input aria-label={label} type="range" min="0" max="100" step="1" value={active ? value : 0}
            onChange={event => {
              const level = Number(event.target.value)/100;
              audio.adjust({ ...exclusive, audioEnabled:true, [enabled]:!!level, [volume]:level });
            }}/>
          <output>{active ? value : 0}%</output>
        </div>;
      })}
      <button className="primary-button sound-preview" type="button" disabled={!audio.sfxEnabled || !audio.audioEnabled || !audio.sfxLevel}
        onClick={() => audio.playSfx('forge',3)}>▶ {m.listen}</button>
    </Sheet>
  </>;
}

// Extra context stays available without moving the answers or the next button.
export function Explanation({ locale, level, feedback, onSfx }) {
  const dialog = useRef(null);
  const m = missionCopy(locale);
  return <>
    <button type="button" className="explain" aria-haspopup="dialog"
      onClick={() => { onSfx('click'); dialog.current.showModal(); dialog.current.scrollTop = 0; }}>
      {m.learn}
    </button>
    <Sheet dialog={dialog} locale={locale} title={m.why} className="explanation">
      <h3>{level.question}</h3>
      <p>{m.choice} · {level.options[feedback.optionIndex]}</p>
      <p className="truth">{m.solution} · {level.options[level.answerIndex]}</p>
      <p>{level.optionFeedback[feedback.optionIndex]}</p>
      <p>{level.explanation}</p>
      {!level.hint && <blockquote>{level.boss}「{feedback.correct ? level.defeatedLine : level.attackLine}」</blockquote>}
    </Sheet>
  </>;
}
