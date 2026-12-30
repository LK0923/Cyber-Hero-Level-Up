import { useCallback, useEffect, useRef, useState } from 'react';
import { createGameMixer } from './gameMixer.js';

const preferences = {
  audioEnabled: ['cyberHero.audio.enabled.v1', true],
  sfxEnabled: ['cyberHero.sfx.v1', true],
  musicEnabled: ['cyberHero.music.enabled.v1', true],
  sfxLevel: ['cyberHero.sfx.volume.v1', .91],
  musicLevel: ['cyberHero.music.volume.v1', .66],
};

function readPreferences() {
  return Object.fromEntries(Object.entries(preferences).map(([id, [key, fallback]]) => {
    let value;
    try { value = localStorage.getItem(key); } catch { /* In-memory controls still work. */ }
    if (value == null) return [id, fallback];
    if (typeof fallback === 'boolean') return [id, value === 'true'];
    return [id, +value >= 0 && +value <= 1 ? +value : fallback];
  }));
}

export function useGameAudio(score, scene) {
  const [mix, setMix] = useState(readPreferences);
  const mixer = useRef(null);
  const state = useRef({ ...mix, score, scene });

  const enable = useCallback(() => {
    if (document.hidden) return;
    if (!mixer.current) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        const context = new Context({ latencyHint: 'interactive' });
        // Start the hardware inside the actual user gesture, before any fetch.
        const silent = context.createBufferSource();
        silent.buffer = context.createBuffer(1, 1, context.sampleRate);
        silent.connect(context.destination);
        silent.start();
        mixer.current = createGameMixer(context);
        mixer.current.setMix(state.current);
      } catch { return; } // A device without audio must still be able to play.
    }
    mixer.current.resume();
  }, []);

  useEffect(() => {
    const unlock = () => { if (state.current.audioEnabled) enable(); };
    const pause = () => mixer.current?.pause();
    const resume = () => { if (mixer.current) mixer.current.resume(); };
    const visibility = () => document.hidden ? pause() : resume();
    const gestures = ['pointerdown', 'touchend', 'keydown', 'click'];
    gestures.forEach(type => window.addEventListener(type, unlock, {capture:true, passive:true}));
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      gestures.forEach(type => window.removeEventListener(type, unlock, true));
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', resume);
      mixer.current?.close();
      mixer.current = null;
    };
  }, [enable]);

  useEffect(() => {
    state.current = { ...mix, score, scene };
    mixer.current?.setMix(state.current);
  }, [mix, score, scene]);

  const adjust = useCallback(patch => {
    const next = {...state.current, ...patch};
    state.current = next;
    if (next.audioEnabled) enable();
    mixer.current?.setMix(next);
    for (const [name,value] of Object.entries(patch)) {
      try { localStorage.setItem(preferences[name][0], String(value)); } catch { /* optional */ }
    }
    setMix(prev => ({ ...prev, ...patch }));
  }, [enable]);

  const playSfx = useCallback((name, level) => mixer.current?.play(name, level), []);
  return { ...mix, playSfx, adjust };
}
