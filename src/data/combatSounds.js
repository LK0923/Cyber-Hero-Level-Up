// All sound is from the new recordings. The mono effects bank has 50 ms guards
// between cuts for sample-accurate attacks after Web Audio resampling on mobile.
export const samples = {
  steel: [0.05, 0.941], slam: [1.041, 1.34], magic: [2.431, 1.165],
  break: [3.646, 1.398], latch: [5.094, 0.38], prism: [5.524, 1.52],
  growl: [7.094, 0.853], shock: [7.997, 1.204], forge: [9.251, 2.642],
  chain: [11.943, 0.896], mist: [12.889, 1.404], ring: [14.343, 0.677],
  click: [15.07, 0.431], spark: [15.551, 1.401], wing: [17.002, 1.264],
};

export const scores = { watch: 16, breach: 16, cipher: 24, sky: 24, core: 16, dawn: 6.3 };
export const audioFiles = ['effects.wav', ...Object.keys(scores).map(key => key + '.mp3')];

export function scoreFor(view, stage, complete) {
  if (view === 'report' || view === 'result') return complete ? 'dawn' : 'watch';
  if (view !== 'battle') return 'watch';
  return stage <= 3 ? 'breach' : stage <= 6 ? 'cipher' : stage <= 9 ? 'sky' : 'core';
}

const counters = ['hook','rush','ghost','hotline','chains','tickets','clock','keys','vortex','abyss'];
export function combatSound(stage, heroId, correct) {
  return correct ? (heroId === 'female' ? 'wand' : 'blade') : counters[stage-1];
}

// Each cut has its own envelope and playback speed. Different attacks can
// share material while keeping the gesture and the point of impact distinct.
function cut(sample, gain, delay = 0, rate = 1, offset = 0, length = Infinity) {
  const [start, duration] = samples[sample];
  return { sample, gain, delay, rate, start: start + offset, duration: Math.min(length, duration - offset) };
}

export function soundLayers(name, rank = 1) {
  const level = Math.max(1, Math.min(4, rank));
  if (name.startsWith('medal-')) {
    // Class signature on arrival, a separate accent when the medal lands.
    const [,award,hero] = name.split('-');
    const lead = hero === 'female'
      ? cut('magic',.36,0,1.18,.24,.63) : cut('steel',.33,0,1.25,.01,.63);
    switch (award) {
      case 'perfect': return [lead, cut('wing',.44,.15,.94),cut('prism',.51,.49,.86),cut('wing',.25,.77,1.4,.38)];
      case 'restored': return [lead, cut('spark',.4,.21,1.18,.38),cut('wing',.45,.38,1.31),cut('prism',.52,.65,1.13)];
      case 'breaker': return [lead, cut('shock',.44,.36,.95,.12),cut('prism',.51,.56,.78)];
      case 'guard': return [lead, cut('latch',.49,.36,.84),cut('steel',.48,.47,.91),cut('prism',.4,.76,.94)];
      case 'resolve': return [lead, cut('wing',.28,.25,.88),cut('spark',.4,.58,.87,.36)];
    }
  }
  switch (name) {
    case 'click': return [cut('latch', .42, 0, 1.35, .015, .135)];
    case 'card': return [cut('click', .26, 0, 1.42, .14), cut('wing', .23, .03, 1.54, .51)];
    case 'choose-male': return [cut('steel', .8),cut('latch', .5, .2, .84)];
    case 'choose-female': return [cut('magic', .69, 0, 1.18, .19),cut('wing', .55, .06, 1.42)];
    case 'blade':
    case 'wand': {
      const layers = name === 'blade'
        ? [cut('steel', .72, .025, 1.12 - level*.06), cut('slam', .68, .15, 1.09 - level*.04)]
        : [cut('magic', .81, 0, 1.16, .19), cut('wing', .56, .22, 1.31)];
      if (level === 2) layers.push(cut('spark', .44, .13, 1.35, .33));
      if (level === 3) layers.push(cut('shock', .61, .12, .93), cut('steel', .32, .32, 1.36));
      if (level === 4) layers.push(cut('wing', .67, 0, .81), cut('spark', .48, .15, 1.14, .42), cut('forge', .4, .32, 1.19, .72));
      return layers;
    }
    case 'hook': return [cut('chain',.72,0,1.42),cut('latch',.68,.28,.8)];
    case 'rush': return [cut('mist',.44,0,1.73,.12),cut('slam',.7,.19,.93)];
    case 'ghost': return [cut('mist',.69,0,.92),cut('growl',.37,.18,1.25)];
    case 'hotline': return [cut('ring',.45,0,1.12),cut('click',.59,.27,1.2,.13)];
    case 'chains': return [cut('chain',.86,0,.75),cut('chain',.52,.15,.94),cut('latch',.59,.34,.74)];
    case 'tickets': return [0,.095,.19].map((t,i)=>cut('click',.47,t,1.14+i*.2,.147));
    case 'clock': return [0,.14,.25].map((t,i)=>cut('latch',.62,t,1.2-i*.19,.015,.1));
    case 'keys': return [cut('latch',.7,0,.8),cut('steel',.68,.19,.84)];
    case 'vortex': return [cut('mist',.66,0,1.3),cut('spark',.62,.17,.87,.36)];
    case 'abyss': return [cut('growl',.68,0,.82),cut('shock',.73,.19,.84)];
    case 'armor': return [cut('break',.57+.046*level,0,1.23-level*.095),cut('chain',.48,.08,1.06)];
    case 'boss': return [cut('growl',.65,0,.76),cut('chain',.4,.17,.68)];
    case 'shatter': return [cut('shock',.84,0,.76,.10),cut('break',.77,.03,.8),cut('spark',.61,.14,.9,.39)];
    case 'forge': return [
      cut('forge',.87),cut('latch',.49,.32,1.36),cut('steel',.54,.57, .95+level*.055),
      cut('wing',.46,.72,1.04+level*.075),
      ...(level > 2 ? [cut('shock',.55,.51,.9),cut('spark',.38,.81,1.36,.45)] : []),
    ];
    case 'loot-male': return [cut('latch',.23,0,1.3),cut('prism',.46,.045,.72+level*.055)];
    case 'loot-female': return [cut('wing',.19,0,1.18,.5),cut('prism',.47,.03,.86+level*.05)];
    case 'victory': return [cut('wing',.44,0,.94),cut('prism',.5,.26,.86),cut('wing',.28,.75,1.4,.38)];
    case 'repair': return [cut('latch',.6,0,.85),cut('spark',.47,.09,1.14,.35),cut('magic',.54,.18,1.3,.26)];
    case 'wrong': return [cut('shock',.55,0,.82)];
    default: return [];
  }
}
