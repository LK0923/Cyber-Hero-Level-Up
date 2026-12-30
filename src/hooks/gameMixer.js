import { scores, soundLayers } from '../data/combatSounds.js';

const gainAt = (gain, target, now, tau = .022) => {
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(target, now, tau);
};

// One listener and two separate faders. The score can duck on impact without
// changing the user's volume. The bank and only the current score stay decoded.
export function createGameMixer(context) {
  const node = (parent, level) => {
    const g = context.createGain();
    g.gain.value = level;
    g.connect(parent);
    return g;
  };
  const output = node(context.destination, .93);
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 8;
  limiter.ratio.value = 9;
  limiter.attack.value = .003;
  limiter.release.value = .16;
  limiter.connect(output);
  const effects = node(limiter, 0);
  const bed = node(limiter, 0);
  const duck = node(bed, 1);
  const live = new Set();
  const pending = new Map();
  let playing, selected, bank, preferences;
  let request = 0, turn = 0, closed = false, duckUntil = 0;
  const muted = () => !preferences.audioEnabled || !preferences.sfxEnabled || !preferences.sfxLevel;

  function load(name) {
    if (!pending.has(name)) {
      const job = fetch('/audio/' + name)
        .then(response => {
          if (!response.ok) throw new Error('Audio unavailable');
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .catch(() => null)
        .finally(() => pending.delete(name));
      pending.set(name, job);
    }
    return pending.get(name);
  }

  function warmEffects() {
    if (closed || muted() || bank) return;
    load('effects.wav').then(value => { if (!closed) bank = value; });
  }

  function fadeScore() {
    if (!playing) return;
    const { source, volume } = playing;
    const now = context.currentTime;
    playing = null;
    gainAt(volume.gain, 0, now, .078);
    source.stop(now + .42);
  }

  async function switchScore(name) {
    if (closed || selected === name) return;
    selected = name;
    const ticket = ++request;
    if (!name) return fadeScore();
    const buffer = await load(name + '.mp3');
    if (closed || ticket !== request) return;
    fadeScore();
    if (!buffer) { selected = null; return; }
    const now = context.currentTime;
    const volume = node(duck, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = name !== 'dawn';
    source.loopEnd = Math.min(buffer.duration, scores[name]);
    source.connect(volume);
    gainAt(volume.gain, name === 'dawn' ? 1.22 : 1, now, .073);
    playing = { source, volume };
    source.onended = () => {
      source.disconnect();
      volume.disconnect();
      if (playing?.source === source) {
        playing = null;
        // Let the short fanfare resolve once, then return to the night theme.
        if (!closed && name === 'dawn') switchScore('watch');
      }
    };
    source.start();
  }

  function stopEffects() {
    turn++;
    const now = context.currentTime;
    for (const [source, envelope] of live) {
      gainAt(envelope.gain, 0, now, .006);
      source.stop(now + .035);
    }
    live.clear();
    duckUntil = 0;
    gainAt(duck.gain, 1, now);
  }

  function setMix(settings) {
    if (closed) return;
    const now = context.currentTime;
    const changed = preferences?.scene !== settings.scene;
    preferences = settings;
    const {audioEnabled, musicEnabled, musicLevel, sfxLevel, score} = settings;
    if (changed || muted()) stopEffects();
    gainAt(effects.gain, muted() ? 0 : sfxLevel, now, .008);
    const music = audioEnabled && musicEnabled && musicLevel > 0;
    gainAt(bed.gain, music ? musicLevel * .76 : 0, now);
    const target = music ? score : null;
    if (changed || target !== 'dawn' || !selected) switchScore(target);
    if (changed && score === 'core') play('boss');
    warmEffects();
  }

  function play(name, level = 1) {
    if (closed || muted() || document.hidden) return;
    const layers = soundLayers(name, level);
    if (!layers.length) return;
    const at = context.currentTime;
    const token = turn;
    const fire = buffer => {
      if (!buffer || closed || token !== turn || muted() || document.hidden) return;
      const now = context.currentTime;
      if (now - at > .55) return;
      // For brief cues leave the bed alone. One long cue cannot be un-ducked
      // early by a shorter one (for example the card landing after a strike).
      if (!name.startsWith('medal-') && !['click','card','loot-male','loot-female','victory'].includes(name)) {
        const duration = name === 'forge' ? 1.46 : name === 'shatter' ? 1.12 : .52;
        duckUntil = Math.max(duckUntil, now + duration);
        gainAt(duck.gain, .46, now, .034);
        duck.gain.setTargetAtTime(1, duckUntil, .17);
      }
      for (const layer of layers) {
        const { gain, delay, rate, start, duration } = layer;
        const when = Math.max(now, at + delay);
        const end = when + duration/rate;
        const envelope = node(effects, 0);
        envelope.gain.setValueAtTime(0, when);
        envelope.gain.linearRampToValueAtTime(gain, when+.004);
        envelope.gain.setValueAtTime(gain, end-.026);
        envelope.gain.linearRampToValueAtTime(0, end);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        source.connect(envelope);
        const entry = [source, envelope];
        live.add(entry);
        source.onended = () => { live.delete(entry); source.disconnect(); envelope.disconnect(); };
        source.start(when, start, duration);
      }
    };
    if (bank) fire(bank);
    else load('effects.wav').then(fire);
  }

  return {
    play,
    setMix,
    resume() {
      if (closed || document.hidden) return;
      if (context.state !== 'running') context.resume().catch(() => {});
      if (preferences) {
        warmEffects();
        if (!selected && preferences.audioEnabled && preferences.musicEnabled && preferences.musicLevel) {
          switchScore(preferences.score);
        }
      }
    },
    pause() {
      if (closed) return;
      stopEffects();
      context.suspend().catch(() => {});
    },
    close() {
      closed = true;
      request++;
      stopEffects();
      fadeScore();
      bank = null;
      context.close().catch(() => {});
    },
  };
}
