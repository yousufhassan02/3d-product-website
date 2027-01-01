// Makes a stereo soundtrack for a demo video: a quiet music bed plus effects placed on the exact frames
// where things happen. Every sound is synthesised here, so there is nothing to license.
import { writeFileSync } from 'node:fs';

const RATE = 48000, TAU = Math.PI * 2;
const LEVEL = 2.3; // brings the mix to a normal listening level; tanh rounds off anything too loud
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1; // same sound on every run
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

/** Adds one sound to the mix. `voice(t)` returns a sample for t seconds after `at`. */
function add([left, right], at, length, gain, pan, voice) {
  const start = Math.round(at * RATE), l = gain * Math.sqrt((1 - pan) / 2), r = gain * Math.sqrt((1 + pan) / 2);
  for (let i = 0; i < length * RATE; i++) {
    const k = start + i;
    if (k >= left.length) return;
    const fade = Math.min(1, (length - i / RATE) / 0.01); // no click at the end
    const s = voice(i / RATE) * fade;
    left[k] += s * l;
    right[k] += s * r;
  }
}

/** Noise through a band-pass whose centre moves over time. */
function sweep(freq, q) {
  let low = 0, band = 0;
  return (t) => {
    const f = 2 * Math.sin((Math.PI * Math.min(freq(t), 7000)) / RATE);
    low += f * band;
    band += f * (noise() - low - band / q);
    return band;
  };
}

const effects = {
  key: (mix, t) => { // one key press
    const f = 1500 + noise() * 350, n = sweep(() => f, 1.4);
    add(mix, t, 0.035, 0.55, noise() * 0.25, (s) => n(s) * Math.exp(-s / 0.006));
  },
  click: (mix, t) => {
    const n = sweep(() => 2600, 1.5);
    add(mix, t, 0.05, 0.6, 0.15, (s) => n(s) * Math.exp(-s / 0.005) + 0.3 * Math.sin(TAU * 1250 * s) * Math.exp(-s / 0.008));
  },
  lift: (mix, t) => { // a part leaves: a short breath of air, rising
    const n = sweep((s) => 500 + 3800 * s, 1.6);
    add(mix, t, 0.3, 0.42, -0.15, (s) => n(s) * Math.sin(Math.PI * Math.min(1, s / 0.3)) ** 2);
  },
  snap: (mix, t) => { // a magnet lands: contact, a few metal tones, a little weight
    const n = sweep(() => 3200, 1.2);
    add(mix, t, 0.3, 0.6, -0.15, (s) =>
      0.9 * n(s) * Math.exp(-s / 0.004)
      + 0.3 * Math.sin(TAU * 2150 * s) * Math.exp(-s / 0.022)
      + 0.18 * Math.sin(TAU * 3470 * s) * Math.exp(-s / 0.014)
      + 0.75 * Math.sin(TAU * (92 + 70 * Math.exp(-s / 0.012)) * s) * Math.exp(-s / 0.055));
  },
  finish: (mix, t) => { // a new material: a soft shimmer
    [88, 93, 95, 100].forEach((n, i) => add(mix, t + i * 0.045, 0.7, 0.11, -0.3 + i * 0.2,
      (s) => Math.sin(TAU * midi(n) * s) * Math.min(1, s / 0.004) * Math.exp(-s / 0.16)));
  },
  step: (mix, t) => add(mix, t, 0.12, 0.3, -0.2, // a line of output
    (s) => Math.sin(TAU * 740 * s) * Math.min(1, s / 0.002) * Math.exp(-s / 0.025)),
  slide: (mix, t) => { // a window moves in
    const n = sweep((s) => 350 + 1500 * Math.sin(Math.PI * Math.min(1, s / 0.6)), 0.9);
    add(mix, t, 0.6, 0.45, 0.2, (s) => n(s) * Math.sin(Math.PI * Math.min(1, s / 0.6)) ** 2);
  },
  done: (mix, t) => [76, 83, 88].forEach((n, i) => add(mix, t + i * 0.085, 0.9, 0.12, 0,
    (s) => Math.sin(TAU * midi(n) * s + 0.8 * Math.sin(TAU * midi(n) * 2 * s) * Math.exp(-s / 0.1)) * Math.min(1, s / 0.003) * Math.exp(-s / 0.22))),
};

/** 96 bpm, four chords, soft keys over a pad and a light pulse. */
function music(mix, seconds) {
  const beat = 60 / 96, bar = beat * 4;
  const chords = [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 60, 64, 67, 74], [43, 59, 62, 67, 69]];
  const rhythm = [0, 0.75, 1.5, 2.5, 3.25];
  for (let b = 0; b * bar < seconds; b++) {
    const [bass, ...tones] = chords[b % chords.length], at = b * bar;
    tones.forEach((n, i) => {
      const f = midi(n);
      add(mix, at, bar + 0.6, 0.016, (i - 1.5) * 0.4, (s) =>
        (Math.sin(TAU * f * s) + Math.sin(TAU * f * 1.003 * s) + 0.25 * Math.sin(TAU * f * 2 * s)) * Math.min(1, s / 0.5) * Math.min(1, (bar + 0.6 - s) / 0.6));
    });
    rhythm.forEach((r, i) => {
      const f = midi(tones[(i * 2 + b) % 4] + 12);
      add(mix, at + r * beat, 1.1, 0.05, i % 2 ? 0.35 : -0.35, (s) =>
        Math.sin(TAU * f * s + 1.6 * Math.exp(-s / 0.09) * Math.sin(TAU * f * 2 * s)) * Math.min(1, s / 0.004) * Math.exp(-s / 0.32));
    });
    [0, 2.5].forEach((r) => add(mix, at + r * beat, 0.9, 0.11, 0, (s) =>
      Math.sin(TAU * midi(bass) * s) * Math.min(1, s / 0.01) * Math.exp(-s / 0.4)));
    for (let i = 0; i < 4; i++) {
      add(mix, at + i * beat, 0.25, 0.15, 0, (s) => Math.sin(TAU * (48 * s + 2.2 * (1 - Math.exp(-s / 0.025)))) * Math.exp(-s / 0.075));
      const hat = sweep(() => 6800, 1);
      add(mix, at + (i + 0.5) * beat, 0.05, 0.035, 0.25, (s) => hat(s) * Math.exp(-s / 0.012));
    }
  }
}

/** events: [{ t, kind }] with t in seconds and kind a name in `effects`. Writes a 16-bit WAV. */
export function writeSoundtrack(file, seconds, events) {
  const length = Math.round(seconds * RATE), mix = [new Float32Array(length), new Float32Array(length)];
  music(mix, seconds);
  for (const { t, kind } of events) {
    if (!effects[kind]) throw new Error(`No sound called ${kind}`);
    effects[kind](mix, t);
  }
  const data = Buffer.alloc(44 + length * 4);
  data.write('RIFF'); data.writeUInt32LE(36 + length * 4, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22); data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(length * 4, 40);
  for (let i = 0; i < length; i++) {
    const t = i / RATE, fade = Math.min(1, t / 0.25, (seconds - t) / 1.2);
    mix.forEach((channel, c) => data.writeInt16LE(Math.round(Math.tanh(channel[i] * fade * LEVEL) * 32767), 44 + i * 4 + c * 2));
  }
  writeFileSync(file, data);
}
