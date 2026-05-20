import { useCallback, useEffect, useRef, useState } from 'react';

const AUDIO_KEY = 'cyberHero.audio.enabled.v1';
const MUSIC_KEY = 'cyberHero.music.enabled.v1';

function readPreference(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value == null ? fallback : value === 'true';
  } catch {
    return fallback;
  }
}

export function useGameAudio() {
  const [audioEnabled, setAudioEnabled] = useState(() => readPreference(AUDIO_KEY, true));
  const [musicEnabled, setMusicEnabled] = useState(() => readPreference(MUSIC_KEY, false));
  const contextRef = useRef(null);
  const musicRef = useRef(null);

  const getContext = useCallback(() => {
    if (!audioEnabled) return null;
    if (!contextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      contextRef.current = new AudioContextClass();
    }
    if (contextRef.current.state === 'suspended') {
      contextRef.current.resume();
    }
    return contextRef.current;
  }, [audioEnabled]);

  const stopMusic = useCallback(() => {
    if (!musicRef.current) return;
    musicRef.current.nodes.forEach((node) => node.stop?.());
    musicRef.current.gain.disconnect();
    musicRef.current = null;
  }, []);

  const playSfx = useCallback((type) => {
    const context = getContext();
    if (!context) return;

    const now = context.currentTime;
    const gain = context.createGain();
    const oscillator = context.createOscillator();
    const secondary = context.createOscillator();
    const filter = context.createBiquadFilter();

    const presets = {
      click: { freq: 520, second: 780, duration: 0.08, volume: 0.05, type: 'triangle' },
      correct: { freq: 620, second: 940, duration: 0.18, volume: 0.08, type: 'triangle' },
      wrong: { freq: 170, second: 90, duration: 0.22, volume: 0.08, type: 'sawtooth' },
      card: { freq: 760, second: 1320, duration: 0.42, volume: 0.08, type: 'sine' },
      boss: { freq: 82, second: 124, duration: 0.52, volume: 0.1, type: 'sawtooth' },
      victory: { freq: 660, second: 990, duration: 0.48, volume: 0.08, type: 'triangle' },
    };
    const preset = presets[type] || presets.click;

    oscillator.type = preset.type;
    secondary.type = type === 'wrong' || type === 'boss' ? 'square' : 'sine';
    oscillator.frequency.setValueAtTime(preset.freq, now);
    secondary.frequency.setValueAtTime(preset.second, now);
    if (type === 'correct' || type === 'victory') {
      oscillator.frequency.exponentialRampToValueAtTime(preset.freq * 1.7, now + preset.duration);
    }
    if (type === 'wrong' || type === 'boss') {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, preset.freq * 0.45), now + preset.duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'boss' ? 620 : 1800, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(preset.volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration);

    oscillator.connect(filter);
    secondary.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    secondary.start(now);
    oscillator.stop(now + preset.duration + 0.02);
    secondary.stop(now + preset.duration + 0.02);
  }, [getContext]);

  useEffect(() => {
    window.localStorage.setItem(AUDIO_KEY, String(audioEnabled));
    if (!audioEnabled) {
      stopMusic();
    }
  }, [audioEnabled, stopMusic]);

  useEffect(() => {
    window.localStorage.setItem(MUSIC_KEY, String(musicEnabled));
    if (!audioEnabled || !musicEnabled) {
      stopMusic();
      return;
    }

    const context = getContext();
    if (!context || musicRef.current) return;

    const gain = context.createGain();
    const bass = context.createOscillator();
    const pulse = context.createOscillator();
    const filter = context.createBiquadFilter();

    bass.type = 'triangle';
    pulse.type = 'sine';
    bass.frequency.value = 82.41;
    pulse.frequency.value = 164.82;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    gain.gain.value = 0.018;

    bass.connect(filter);
    pulse.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    bass.start();
    pulse.start();
    musicRef.current = { gain, nodes: [bass, pulse] };

    return stopMusic;
  }, [audioEnabled, getContext, musicEnabled, stopMusic]);

  return {
    audioEnabled,
    musicEnabled,
    playSfx,
    setAudioEnabled,
    setMusicEnabled,
  };
}
