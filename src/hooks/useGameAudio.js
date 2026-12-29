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

// A short rising sweep and inharmonic metal resonances. The hammer lands
// 310 ms after the charge begins, on the frame showing the new armor.
function playForge(context, output, rank) {
  const now = context.currentTime;
  function strike(start, end, offset, duration, peak, attack = .008) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const at = now + offset;
    oscillator.frequency.setValueAtTime(start, at);
    oscillator.frequency.exponentialRampToValueAtTime(end, at+duration);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(peak, at+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, at+duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.start(at);
    oscillator.stop(at+duration+.01);
  }
  strike(165, 1220, 0, .34, .07, .24);
  strike(230, 58, .31, .26, .13);
  const metal = 440 + rank*85;
  for (const [ratio, volume, decay] of [[1,.075,1.1],[2.61,.041,.79],[4.13,.023,.45]]) {
    strike(metal*ratio*1.025, metal*ratio, .31, decay, volume);
  }
  strike(1960, 2480, .5, .62, .021);
}

export function useGameAudio(damageStage = 0) {
  const [audioEnabled, setAudioEnabled] = useState(() => readPreference(AUDIO_KEY, true));
  const [sfxEnabled, setSfxEnabled] = useState(() => readPreference('cyberHero.sfx.v1', true));
  const [musicEnabled, setMusicEnabled] = useState(() => readPreference(MUSIC_KEY, true));
  const contextRef = useRef(null);
  const graphRef = useRef(null);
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
    if (!document.hidden && ['interrupted','suspended'].includes(contextRef.current.state)) {
      contextRef.current.resume().catch(() => {
        // Safe catch for suspended context resume rejections before user interaction
      });
    }
    return contextRef.current;
  }, [audioEnabled]);

  const getAudioGraph = useCallback((context) => {
    if (graphRef.current?.context === context) return graphRef.current;

    const masterGain = context.createGain();
    const sfxGain = context.createGain();
    const musicGain = context.createGain();
    const compressor = context.createDynamicsCompressor();

    masterGain.gain.setValueAtTime(0.82, context.currentTime);
    sfxGain.gain.setValueAtTime(0.9, context.currentTime);
    musicGain.gain.setValueAtTime(0.72, context.currentTime);
    compressor.threshold.setValueAtTime(-22, context.currentTime);
    compressor.knee.setValueAtTime(24, context.currentTime);
    compressor.ratio.setValueAtTime(8, context.currentTime);
    compressor.attack.setValueAtTime(0.006, context.currentTime);
    compressor.release.setValueAtTime(0.18, context.currentTime);

    sfxGain.connect(compressor);
    musicGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(context.destination);

    graphRef.current = { context, masterGain, sfxGain, musicGain, compressor };
    return graphRef.current;
  }, []);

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
    const visibility = () => {
      if (document.hidden) contextRef.current?.suspend().catch(() => {});
      else unlock();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('click', unlock);
    window.addEventListener('touchstart', unlock);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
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
    if (!sfxEnabled) return;
    const context = getContext();
    if (!context) return;
    const { sfxGain } = getAudioGraph(context);

    if (type === 'forge') return playForge(context, sfxGain, combo);

    const accents = {
      disconnect:[820,540], cut:[180,1350], scan:[640,1640], update:[450,920],
      revoke:[1080,360], cloud:[720,1080], purify:[520,1560],
    };
    const accent = accents[type];
    const impact = accent || ['shield','crystal','crack','lock','seal','alarm','ghost'].includes(type);
    const now = context.currentTime + (impact ? 0.17 : 0);
    if (impact) {
      const volume = graphRef.current.musicGain.gain;
      volume.cancelScheduledValues(context.currentTime);
      volume.setTargetAtTime(0.23, context.currentTime, 0.04);
      volume.setTargetAtTime(0.72, now + 0.42, 0.22);
    }
    const gain = context.createGain();
    const oscillator = context.createOscillator();
    const secondary = context.createOscillator();
    const filter = context.createBiquadFilter();
    const delay = context.createDelay();
    const delayGain = context.createGain();

    const presets = {
      lock: { freq: 314, second: 1800, duration: 0.19, volume: 0.082, type: 'square', filter: 2300 },
      seal: { freq: 810, second: 1215, duration: 0.5, volume: 0.078, type: 'sine', filter: 3300 },
      alarm: { freq: 415, second: 424, duration: 0.35, volume: 0.065, type: 'triangle', filter: 1550 },
      ghost: { freq: 570, second: 288, duration: 0.56, volume: 0.07, type: 'sine', filter: 1800 },
      shield: { freq: 436, second: 1225, duration: 0.38, volume: 0.088, type: 'triangle', filter: 3700 },
      crystal: { freq: 988, second: 2480, duration: 0.57, volume: 0.069, type: 'sine', filter: 4500 },
      crack: { freq: 128, second: 69, duration: 0.24, volume: 0.082, type: 'sawtooth', filter: 1300 },
      click: { freq: 520, second: 780, duration: 0.08, volume: 0.045, type: 'triangle', filter: 2600 },
      correct: { freq: 620, second: 940, duration: 0.2, volume: 0.078, type: 'triangle', filter: 3600 },
      wrong: { freq: 170, second: 90, duration: 0.24, volume: 0.082, type: 'sawtooth', filter: 980 },
      card: { freq: 760, second: 1320, duration: 0.46, volume: 0.082, type: 'sine', filter: 4200 },
      boss: { freq: 82, second: 124, duration: 0.58, volume: 0.105, type: 'sawtooth', filter: 700 },
      victory: { freq: 660, second: 990, duration: 0.52, volume: 0.084, type: 'triangle', filter: 4600 },
    };
    const preset = accent ? {
      ...presets.crystal, freq:accent[0], second:accent[1], duration:type === 'purify' ? 0.72 : 0.35,
    } : presets[type] || presets.click;

    const pitchDrift = 1 + (Math.random() - 0.5) * 0.035;
    let baseFreq = preset.freq * pitchDrift;
    let secFreq = preset.second * pitchDrift;

    if (type === 'correct') {
      const pitchMultiplier = 1 + Math.min(8, combo - 1) * 0.12;
      baseFreq = preset.freq * pitchMultiplier;
      secFreq = preset.second * pitchMultiplier;
    }

    oscillator.type = preset.type;
    secondary.type = type === 'wrong' || type === 'boss' ? 'square' : 'sine';
    oscillator.frequency.setValueAtTime(baseFreq, now);
    secondary.frequency.setValueAtTime(secFreq, now);
    if (accent) oscillator.frequency.exponentialRampToValueAtTime(accent[1], now + preset.duration);
    if (type === 'lock') {
      secondary.frequency.setValueAtTime(540, now + 0.065);
    }
    if (type === 'ghost' || type === 'seal') {
      secondary.frequency.exponentialRampToValueAtTime(type === 'ghost' ? 82 : 2350, now + preset.duration);
    }
    if (type === 'correct' || type === 'victory') {
      oscillator.frequency.exponentialRampToValueAtTime(baseFreq * 1.7, now + preset.duration);
    }
    if (type === 'wrong' || type === 'boss') {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, baseFreq * 0.45), now + preset.duration);
    }

    filter.type = type === 'correct' || type === 'card' || type === 'victory' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(preset.filter, now);
    filter.Q.setValueAtTime(type === 'click' ? 0.8 : 1.2, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(preset.volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration);
    delay.delayTime.setValueAtTime(type === 'card' || type === 'victory' ? 0.105 : 0.055, now);
    delayGain.gain.setValueAtTime(type === 'card' || type === 'victory' ? 0.18 : 0.06, now);
    delayGain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration + 0.18);

    oscillator.connect(filter);
    secondary.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    if (type === 'correct' || type === 'card' || type === 'victory') {
      gain.connect(delay);
      delay.connect(delayGain);
      delayGain.connect(sfxGain);
    }

    if (type === 'crack' || type === 'wrong' || type === 'boss' || type === 'card') {
      const noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.16), context.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let index = 0; index < noiseData.length; index += 1) {
        noiseData[index] = (Math.random() * 2 - 1) * (1 - index / noiseData.length);
      }
      const noise = context.createBufferSource();
      const noiseGain = context.createGain();
      const noiseFilter = context.createBiquadFilter();
      noise.buffer = noiseBuffer;
      noiseFilter.type = type === 'card' ? 'highpass' : 'bandpass';
      noiseFilter.frequency.setValueAtTime(type === 'card' ? 2600 : 520, now);
      noiseFilter.Q.setValueAtTime(type === 'boss' ? 0.55 : 1.8, now);
      noiseGain.gain.setValueAtTime(type === 'boss' ? 0.034 : 0.018, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(sfxGain);
      noise.start(now);
      noise.stop(now + 0.17);
    }

    oscillator.start(now);
    secondary.start(now);
    oscillator.stop(now + preset.duration + 0.02);
    secondary.stop(now + preset.duration + 0.02);
  }, [getAudioGraph, getContext, sfxEnabled]);

  useEffect(() => {
    window.localStorage.setItem('cyberHero.sfx.v1', String(sfxEnabled));
    const graph = graphRef.current;
    if (graph) graph.sfxGain.gain.setTargetAtTime(audioEnabled && sfxEnabled ? 0.9 : 0, graph.context.currentTime, 0.01);
  }, [audioEnabled, sfxEnabled]);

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
    const { musicGain } = getAudioGraph(context);

    // Stop existing music first
    stopMusic();

    // BGM Master lowpass filter for premium HP-muffle effect
    const bgmFilter = context.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.setValueAtTime(damageStageRef.current >= 3 ? 400 : 20000, context.currentTime);

    const bgmGain = context.createGain();
    bgmGain.gain.setValueAtTime(0.86, context.currentTime);

    bgmFilter.connect(bgmGain);
    bgmGain.connect(musicGain);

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
      if (document.hidden) return;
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
      gain: bgmGain,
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
  }, [audioEnabled, getAudioGraph, getContext, musicEnabled, stopMusic]);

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
    playSfx, sfxEnabled, setSfxEnabled,
    setAudioEnabled,
    setMusicEnabled,
  };
}
