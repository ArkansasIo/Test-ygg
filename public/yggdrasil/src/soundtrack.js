import { asset } from 'aura-kit/media.js';

// Each score has its own tempo, key, progression, and lead phrase.
const scores = [
  ['lantern', 'The Lantern Vigil', 'Main theme', 63, 45, 'minor', [0, 5, 3, 6], [0, 2, 4, 5, 4, 2], 'haze', 'assets/lantern-vigil.mp3'],
  ['roots', 'Roots Beneath the Road', 'Ashroot Reach', 66, 43, 'dorian', [0, 3, 1, 4], [0, 4, 6, 5, 2, 1], 'haze'],
  ['emberleaf', 'Emberleaf in Winter', 'Ashroot Reach', 76, 50, 'minor', [5, 0, 3, 4], [2, 4, 3, 7, 6, 4], 'pluck'],
  ['gate', 'The Thorn Gate', 'Ashroot Reach', 84, 41, 'phrygian', [0, 1, 3, 1], [0, 1, 5, 4, 1, 2], 'pulse'],
  ['bellkeeper', 'The Hollow Bellkeeper', 'Boss', 104, 40, 'minor', [0, 6, 1, 4], [0, 0, 4, 1, 3, 4], 'march'],
  ['bramble', 'Among the Brambles', 'Encounter', 98, 47, 'dorian', [0, 2, 3, 6], [1, 3, 5, 5, 3, 0], 'pulse'],
  ['silt', 'Silt Stair', 'Drowned Archive', 58, 46, 'dorian', [1, 0, 5, 3], [4, 3, 0, 6, 5, 2], 'haze'],
  ['flood', 'The Stacks After Flood', 'Drowned Archive', 68, 44, 'minor', [0, 2, 5, 0], [0, 7, 6, 4, 2, 0], 'pluck'],
  ['brine', 'Names Written in Brine', 'Drowned Archive', 73, 49, 'phrygian', [1, 4, 0, 2], [1, 2, 4, 1, 6, 5], 'haze'],
  ['ferryman', 'The Hollow Ferryman', 'Boss', 91, 42, 'phrygian', [0, 3, 1, 5], [0, 5, 1, 0, 6, 2], 'march'],
  ['indexer', 'The Drowned Indexer', 'Encounter', 87, 40, 'dorian', [2, 5, 3, 0], [2, 1, 2, 6, 4, 3], 'pulse'],
  ['hearth', 'The Cooling Hearth', 'Ember Court', 67, 48, 'minor', [0, 4, 5, 3], [0, 2, 3, 5, 7, 6], 'haze'],
  ['slag', 'Slag Bridges', 'Ember Court', 86, 45, 'phrygian', [0, 5, 6, 1], [0, 1, 0, 4, 3, 6], 'pulse'],
  ['organ', 'Organ Pipes of Basalt', 'Ember Court', 73, 38, 'minor', [0, 6, 5, 4], [0, 4, 2, 3, 2, 1], 'march'],
  ['regent', 'The Cinder Regent', 'Boss', 113, 43, 'minor', [0, 3, 6, 2], [0, 4, 6, 7, 6, 3], 'march'],
  ['artisan', 'Slagbound Artisan', 'Encounter', 105, 46, 'phrygian', [0, 1, 2, 1], [3, 0, 5, 2, 1, 0], 'pulse'],
  ['lastroot', 'The Last Root', 'Crown of Roots', 61, 39, 'minor', [0, 3, 1, 6], [7, 6, 4, 5, 2, 1], 'haze'],
  ['eclipse', 'Eclipse Gallery', 'Crown of Roots', 79, 47, 'phrygian', [0, 2, 4, 1], [0, 1, 3, 1, 4, 6], 'pluck'],
  ['hollow', 'Throne Hollow', 'Crown of Roots', 64, 41, 'phrygian', [0, 1, 6, 0], [0, 4, 1, 7, 5, 1], 'haze'],
  ['king', 'The Unwritten King', 'Final boss', 118, 38, 'minor', [0, 3, 1, 6], [0, 2, 6, 4, 1, 0], 'march', 'assets/the-unwritten-king.mp3'],
  ['shade', 'Shadow Across the Canopy', 'Encounter', 108, 42, 'phrygian', [0, 4, 1, 0], [5, 1, 0, 6, 3, 1], 'pulse'],
  ['rook', 'A Stone for Rook', 'Companions', 71, 48, 'major', [0, 5, 3, 4], [0, 2, 1, 5, 3, 4], 'pluck'],
  ['ilex', 'Ilex on the Quay', 'Companions', 80, 50, 'dorian', [0, 3, 5, 4], [4, 5, 6, 4, 3, 1], 'pluck'],
  ['brann', 'The Retainer’s Account', 'Companions', 69, 46, 'minor', [2, 0, 5, 4], [4, 5, 7, 2, 3, 2], 'haze'],
  ['market', 'Lantern Market', 'Merchant', 93, 52, 'dorian', [0, 4, 1, 5], [0, 3, 4, 6, 4, 1], 'pluck'],
  ['forge', 'What the Iron Remembers', 'Forge', 94, 41, 'phrygian', [1, 0, 5, 2], [0, 0, 2, 5, 3, 1], 'march'],
  ['return', 'Return the Names', 'Ending', 61, 51, 'major', [0, 3, 5, 4], [0, 2, 7, 6, 5, 2], 'haze'],
  ['silence', 'Keep the Silence', 'Ending', 55, 47, 'dorian', [0, 2, 1, 3], [4, 3, 2, 0, 1, 0], 'haze'],
  ['trial', 'Echo of the Hollow Crown', 'Endgame trial', 121, 39, 'phrygian', [0, 1, 5, 4], [0, 6, 4, 1, 5, 0], 'march'],
  ['fallen', 'Where the Ash Fell', 'Defeat', 52, 40, 'minor', [0, 5, 1, 0], [7, 5, 4, 2, 1, 0], 'haze'],
];

export const tracks = Object.fromEntries(scores.map(([id, name, scene, bpm, key, mode, progression, phrase, style, recording]) => [
  id, { id, name, scene, bpm, key, mode, progression, phrase, style, recording },
]));

const scales = {
  minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11],
};
const pulses = { haze: [0, 2.5], pluck: [0, 0.75, 2, 3], pulse: [0, 0.5, 1.5, 2, 3], march: [0, 1, 1.75, 3] };
const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);
const pitch = (track, degree) => freq(track.key + scales[track.mode][degree % 7] + Math.floor(degree / 7) * 12);
const files = {
  hit: 'assets/ashiron-impact.mp3', rest: 'assets/shrine-chime.mp3',
  guard: 'assets/lantern-shield-block.mp3', loot: 'assets/lantern-loot-pickup.mp3',
};
const cues = {
  hit: [92, 150, 68], heavy: [72, 51, 38], cast: [330, 554, 740], guard: [400, 213, 126],
  dodge: [194, 151, 88], heal: [262, 330, 523], rest: [196, 330, 494], forge: [247, 466, 165],
  loot: [294, 392, 587], defeat: [165, 139, 82], click: [430], level: [220, 277, 330, 440],
  miss: [350, 124], critical: [185, 740, 495], stagger: [164, 90, 65], hurt: [125, 62], blight: [112, 175, 96],
  deposit: [288, 175], withdraw: [175, 288], pack: [196, 247, 330],
};

function note(ctx, dest, type, hz, time, length, volume, attack = 0.012, endHz = hz) {
  const wave = ctx.createOscillator();
  const envelope = ctx.createGain();
  wave.type = type;
  wave.frequency.setValueAtTime(hz, time);
  wave.frequency.exponentialRampToValueAtTime(endHz, time + length);
  envelope.gain.setValueAtTime(0.0001, time);
  envelope.gain.linearRampToValueAtTime(volume, time + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
  wave.connect(envelope).connect(dest);
  wave.start(time);
  wave.stop(time + length + 0.02);
}

export function createSoundtrack() {
  let ctx;
  let music;
  let effects;
  let group;
  let recording;
  let selected = 'lantern';
  let bar = 0;
  let next = 0;
  let musicOn = true;
  let effectsOn = true;
  let volume = 0.55;
  let unlocked = false;
  let arrangement = 'score';
  let visible = true;
  const clips = {};
  for (const [name, path] of Object.entries(files)) {
    try {
      const clip = new Audio(asset(path));
      clip.preload = 'auto';
      clips[name] = clip;
    } catch {
      // Synthesized cues cover missing recordings.
    }
  }

  function stop() {
    recording?.pause();
    recording = null;
    if (group) {
      group.gain.cancelScheduledValues(ctx.currentTime);
      group.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.035);
    }
    group = null;
  }

  function play() {
    stop();
    if (!unlocked || !musicOn) return;
    const score = tracks[selected];
    bar = 0;
    next = ctx.currentTime + 0.08;
    group = ctx.createGain();
    group.connect(music);
    arrangement = score.recording ? 'recording' : 'score';
    if (score.recording) {
      const clip = new Audio(asset(score.recording));
      recording = clip;
      clip.loop = true;
      clip.volume = volume * 0.48;
      clip.play().catch(() => {
        if (recording !== clip) return;
        recording = null;
        arrangement = 'score';
        next = ctx.currentTime + 0.08;
      });
    }
  }

  function configure(options) {
    const wasOn = musicOn;
    musicOn = options.music;
    effectsOn = options.effects;
    volume = options.volume / 100;
    if (ctx) {
      music.gain.setTargetAtTime(volume * 0.65, ctx.currentTime, 0.04);
      effects.gain.setTargetAtTime(effectsOn ? volume * 0.78 : 0, ctx.currentTime, 0.04);
    }
    for (const clip of Object.values(clips)) {
      clip.volume = volume * 0.68;
      if (!effectsOn) clip.pause();
    }
    if (recording) recording.volume = volume * 0.48;
    if (wasOn !== musicOn) play();
  }

  function unlock() {
    if (unlocked) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioEngine = window.AudioContext ?? window.webkitAudioContext;
      ctx = new AudioEngine();
      unlocked = true;
      music = ctx.createGain();
      effects = ctx.createGain();
      music.connect(ctx.destination);
      effects.connect(ctx.destination);
      configure({ music: musicOn, effects: effectsOn, volume: volume * 100 });
      ctx.resume().catch(() => {});
      play();
    } catch {
      unlocked = false;
    }
  }

  function select(id) {
    if (!tracks[id] || id === selected) return;
    selected = id;
    play();
  }

  function tick() {
    if (!group || recording || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
    if (next > ctx.currentTime + 0.18) return;
    const score = tracks[selected];
    const beat = 60 / score.bpm;
    const steps = pulses[score.style];
    const degree = score.progression[bar % score.progression.length];
    const section = Math.floor((bar % 16) / 4);
    const bass = pitch(score, degree) / 2;
    note(ctx, group, 'sine', bass, next, beat * 3.9, 0.087, 0.30);
    for (const part of [0, 2, 4]) {
      note(ctx, group, 'triangle', pitch(score, degree + part), next + part * 0.03, beat * 3.72, 0.025, 0.32);
    }
    steps.forEach((step, index) => {
      const motif = score.phrase[(bar * 2 + index + section) % score.phrase.length];
      const offset = section === 2 ? 7 : section === 3 ? degree : 0;
      const tone = pitch(score, motif + offset + 7);
      const style = score.style;
      note(ctx, group, style === 'march' ? 'sawtooth' : 'triangle', tone, next + beat * step,
        beat * (style === 'haze' ? 1.1 : 0.55), style === 'march' ? 0.029 : 0.047, style === 'haze' ? 0.14 : 0.015);
      if (style === 'march' || (style === 'pulse' && index % 2 === 0)) {
        note(ctx, group, 'sine', index % 2 ? 92 : 68, next + beat * step, 0.22, 0.09, 0.005, 35);
      }
    });
    next += beat * 4;
    bar += 1;
  }

  function cue(name, delay = 0) {
    if (!visible || !unlocked || !effectsOn || !Object.hasOwn(cues, name)) return;
    if (delay) {
      setTimeout(() => cue(name), delay);
      return;
    }
    const synthesize = () => {
      if (!effectsOn) return;
      const percussive = ['hit', 'heavy', 'guard', 'forge', 'critical', 'hurt', 'stagger', 'blight'].includes(name);
      cues[name].forEach((tone, index) => {
        note(ctx, effects, percussive ? 'triangle' : 'sine', tone, ctx.currentTime + index * (percussive ? 0.025 : 0.07),
          percussive ? 0.15 : 0.30, percussive ? 0.12 : 0.095, 0.006, percussive ? tone * 0.51 : tone);
      });
    };
    const clip = clips[name];
    if (clip?.duration > 0) {
      clip.currentTime = 0;
      clip.play().catch(synthesize);
      return;
    }
    synthesize();
  }

  function setVisible(active) {
    visible = active;
    if (!unlocked) return;
    if (visible) {
      ctx.resume().catch(() => {});
      recording?.play().catch(() => {});
    } else {
      ctx.suspend().catch(() => {});
      recording?.pause();
      for (const clip of Object.values(clips)) clip.pause();
    }
  }

  return { unlock, select, configure, cue, tick, setVisible, info: () => ({
    selected, unlocked, arrangement, musicOn, effectsOn, volume: Math.round(volume * 100),
    trackCount: Object.keys(tracks).length,
    clips: Object.fromEntries(Object.entries(clips).map(([id, clip]) => [id, clip.duration > 0])),
  }) };
}
