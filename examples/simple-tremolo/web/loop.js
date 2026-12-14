import { defineInput } from '@soundor/web-runtime/input';

// An original four-chord pad, two seconds a chord: Am7, Fmaj7, C, G.
// It is built so that the tremolo is the only movement you hear:
// - the chords crossfade into each other, with no gap between them;
// - each chord is tuned in just intonation, whole-number ratios to its root,
//   so its notes don't beat against each other into a flutter of their own;
// - the notes hold steady, with a soft, organ-like tone and a bass note.
// It peaks at 0.6: about -17 LUFS, near the level of mastered music.

/** Each chord: its root in hertz, and its notes as ratios to the root. */
const chords = [
  [220, [1, 6 / 5, 3 / 2, 9 / 5]], // Am7: A C E G
  [174.61, [1, 5 / 4, 3 / 2, 15 / 8]], // Fmaj7: F A C E
  [261.63, [1 / 2, 3 / 4, 1, 5 / 4]], // C: C G C E
  [196, [1, 5 / 4, 3 / 2, 2]], // G: G B D G
];
const seconds = 2;
/** How long one chord takes to fade into the next. */
const crossfade = 0.25;
const peak = 0.6;

/** Harmonic amplitudes: a mellow tone, its upper harmonics soft. */
const harmonics = [1, 0.35, 0.18, 0.08, 0.04];

function render(rate) {
  const length = Math.round(rate * seconds * chords.length);
  const total = length / rate;
  const data = new Float32Array(length);
  chords.forEach(([root, ratios], index) => {
    const start = index * seconds;
    // The chord's notes, an octave lower for the bass, quieter.
    const voices = [
      ...ratios.map((ratio) => [root * ratio, 1]),
      [root / 2, 0.8],
    ];
    for (let i = 0; i < length; i++) {
      // Time from the chord's start, wrapped around the loop, so that the
      // first chord fades in smoothly from the end of the last.
      let t = i / rate - start;
      if (t < -total / 2) t += total;
      if (t >= total / 2) t -= total;
      const fadeIn = ramp((t + crossfade / 2) / crossfade);
      const fadeOut = ramp((seconds - t + crossfade / 2) / crossfade);
      const envelope = Math.min(fadeIn, fadeOut);
      if (envelope === 0) continue;
      let sample = 0;
      for (const [frequency, level] of voices) {
        const phase = 2 * Math.PI * frequency * t;
        for (let h = 0; h < harmonics.length; h++) {
          sample += level * harmonics[h] * Math.sin((h + 1) * phase);
        }
      }
      data[i] += envelope * sample;
    }
  });
  let loudest = 0;
  for (const sample of data) loudest = Math.max(loudest, Math.abs(sample));
  for (let i = 0; i < length; i++) data[i] *= peak / loudest;
  return data;
}

/** An equal-power fade, from 0 below 0 to 1 above 1. */
function ramp(x) {
  return Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, x)));
}

/** The loop, rendered once for each sample rate. */
const rendered = new Map();

export default [
  defineInput({
    id: 'pad',
    label: 'Chord loop',
    start({ context, destination, timeInSeconds }) {
      const rate = context.sampleRate;
      if (!rendered.has(rate)) rendered.set(rate, render(rate));
      const data = rendered.get(rate);
      const buffer = context.createBuffer(1, data.length, rate);
      buffer.copyToChannel(data, 0);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(destination);
      source.start(0, timeInSeconds % buffer.duration);
      return () => {
        source.stop();
        source.disconnect();
      };
    },
  }),
];
