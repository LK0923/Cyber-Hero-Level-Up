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

export function useGameAudio(damageStage = 0) {
  const [audioEnabled, setAudioEnabled] = useState(() => readPreference(AUDIO_KEY, true));
  const [musicEnabled, setMusicEnabled] = useState(() => readPreference(MUSIC_KEY, true));
  const contextRef = useRef(null);
  const musicRef = useRef(null);
  const damageStageRef = useRef(damageStage);

  useEffect(() => {
    damageStageRef.current = damageStage;
  }, [damageStage]);

  const getContext = useCallback(() => {
    if (!audioEnabled) return null;
    if (!contextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      contextRef.current = new AudioContextClass();
    }
    if (contextRef.current.state === 'suspended') {
      contextRef.current.resume().catch(() => {
        // Safe catch for suspended context resume rejections before user interaction
      });
    }
    return contextRef.current;
  }, [audioEnabled]);

  // Global user interaction listener to unlock Web Audio API on mobile browsers
  useEffect(() => {
    const unlock = () => {
      if (audioEnabled) {
        const context = getContext();
        if (context && context.state === 'suspended') {
          context.resume().catch(() => {});
        }
      }
    };
    window.addEventListener('click', unlock);
    window.addEventListener('touchstart', unlock);
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, [audioEnabled, getContext]);

  const stopMusic = useCallback(() => {
    if (!musicRef.current) return;
    if (typeof musicRef.current.stop === 'function') {
      musicRef.current.stop();
    } else if (musicRef.current.nodes) {
      musicRef.current.nodes.forEach((node) => {
        try {
          node.stop?.();
        } catch {
          // ignore
        }
      });
      musicRef.current.gain.disconnect();
    }
    musicRef.current = null;
  }, []);

  const playSfx = useCallback((type, combo = 1) => {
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

    let baseFreq = preset.freq;
    let secFreq = preset.second;

    if (type === 'correct') {
      const pitchMultiplier = 1 + Math.min(8, combo - 1) * 0.12;
      baseFreq = preset.freq * pitchMultiplier;
      secFreq = preset.second * pitchMultiplier;
    }

    oscillator.type = preset.type;
    secondary.type = type === 'wrong' || type === 'boss' ? 'square' : 'sine';
    oscillator.frequency.setValueAtTime(baseFreq, now);
    secondary.frequency.setValueAtTime(secFreq, now);
    if (type === 'correct' || type === 'victory') {
      oscillator.frequency.exponentialRampToValueAtTime(baseFreq * 1.7, now + preset.duration);
    }
    if (type === 'wrong' || type === 'boss') {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, baseFreq * 0.45), now + preset.duration);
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
    if (!context) return;

    // Stop existing music first
    stopMusic();

    // BGM Master lowpass filter for premium HP-muffle effect
    const bgmFilter = context.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.setValueAtTime(damageStageRef.current >= 3 ? 400 : 20000, context.currentTime);

    const bgmGain = context.createGain();
    bgmGain.gain.setValueAtTime(1.0, context.currentTime);

    bgmFilter.connect(bgmGain);
    bgmGain.connect(context.destination);

    const bpm = 130;
    const stepDuration = 60 / bpm / 2; // 8th note duration (~0.23s)
    let currentStep = 0;
    let nextNoteTime = context.currentTime;
    let timerId = null;

    // Pentatonic upbeat loop: C major / A minor feel
    const melody = [
      261.63, 329.63, 392.00, 440.00, // C4, E4, G4, A4
      392.00, 329.63, 293.66, 261.63, // G4, E4, D4, C4
      329.63, 392.00, 440.00, 523.25, // E4, G4, A4, C5
      440.00, 392.00, 329.63, 293.66  // A4, G4, E4, D4
    ];

    // Bass line
    const bass = [
      130.81, 130.81, 98.00, 98.00,
      110.00, 110.00, 87.31, 87.31
    ];

    const scheduler = () => {
      if (musicRef.current) {
        musicRef.current.activeNodes = musicRef.current.activeNodes.filter(
          (node) => node.stopTime > context.currentTime
        );
      }

      // Reset nextNoteTime if it falls behind (e.g., when the AudioContext was suspended and then resumed)
      // to prevent catch-up CPU spikes and sound bursts
      if (nextNoteTime < context.currentTime) {
        nextNoteTime = context.currentTime;
      }

      while (nextNoteTime < context.currentTime + 0.1) {
        scheduleNote(currentStep, nextNoteTime);
        nextNoteTime += stepDuration;
        currentStep = (currentStep + 1) % 16;
      }
    };

  const scheduleNote = (step, time) => {
    // 1. Melody Synth
    const osc = context.createOscillator();
    const gainNode = context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(melody[step], time);

    gainNode.gain.setValueAtTime(0, time);
    gainNode.gain.linearRampToValueAtTime(0.015, time + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration - 0.02);

    osc.connect(gainNode);
    gainNode.connect(bgmFilter);
    osc.start(time);
    osc.stop(time + stepDuration);
    osc.stopTime = time + stepDuration;

    if (musicRef.current) {
      musicRef.current.activeNodes.push(osc);
    }

    // 2. Bass Synth
    if (step % 2 === 0) {
      const bassOsc = context.createOscillator();
      const bassGain = context.createGain();
      bassOsc.type = 'sine';

      const bassFreq = bass[Math.floor(step / 2) % 8];
      bassOsc.frequency.setValueAtTime(bassFreq, time);

      bassGain.gain.setValueAtTime(0, time);
      bassGain.gain.linearRampToValueAtTime(0.022, time + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration * 2 - 0.04);

      bassOsc.connect(bassGain);
      bassGain.connect(bgmFilter);
      bassOsc.start(time);
      bassOsc.stop(time + stepDuration * 2);
      bassOsc.stopTime = time + stepDuration * 2;

      if (musicRef.current) {
        musicRef.current.activeNodes.push(bassOsc);
      }
    }
  };

    musicRef.current = {
      activeNodes: [],
      filter: bgmFilter,
      stop: () => {
        if (timerId) clearInterval(timerId);
        if (musicRef.current) {
          musicRef.current.activeNodes.forEach((node) => {
            try {
              node.stop();
            } catch {
              // ignore
            }
          });
        }
      }
    };

    scheduler();
    timerId = setInterval(scheduler, 50);

    return stopMusic;
  }, [audioEnabled, getContext, musicEnabled, stopMusic]);

  // Watch damageState changes to smoothly transition BGM lowpass filter frequency
  useEffect(() => {
    if (musicRef.current && musicRef.current.filter) {
      const context = getContext();
      if (context) {
        const targetFreq = damageStage >= 3 ? 400 : 20000;
        musicRef.current.filter.frequency.setValueAtTime(musicRef.current.filter.frequency.value, context.currentTime);
        musicRef.current.filter.frequency.exponentialRampToValueAtTime(targetFreq, context.currentTime + 0.35);
      }
    }
  }, [damageStage, getContext]);

  return {
    audioEnabled,
    musicEnabled,
    playSfx,
    setAudioEnabled,
    setMusicEnabled,
  };
}
