// The volume curve the processor applies, computed for the graph. It mirrors
// lfo() and gain() in lib/src/processor.rs, so the graph shows the same
// shape the audio has: a calculation from the settings, not a measurement.

export type Waveform = 'sine' | 'triangle' | 'square';

/** lib/src/processor.rs's SQUARE_EDGE_SECONDS. */
export const SQUARE_EDGE_SECONDS = 0.002;

/** The oscillator at `phase` (0 to 1 of a cycle): 1 loudest, 0 quietest. */
export function lfo(waveform: Waveform, phase: number, rate: number): number {
  let value: number;
  switch (waveform) {
    case 'sine':
      value = 0.5 + 0.5 * Math.cos(2 * Math.PI * phase);
      break;
    case 'triangle':
      value = 2 * Math.abs(phase - 0.5);
      break;
    case 'square': {
      const width = Math.min(Math.max(SQUARE_EDGE_SECONDS * rate, 1e-6), 0.5);
      value = (Math.abs(phase - 0.5) - 0.25) / width + 0.5;
      break;
    }
  }
  return Math.min(Math.max(value, 0), 1);
}

/** The gain for an oscillator value, with depth and mix from 0 to 1. */
export function gain(lfoValue: number, depth: number, mix: number): number {
  const wet = 1 - depth * (1 - lfoValue);
  return 1 - mix + mix * wet;
}

/**
 * The gain over `seconds`, as [time, gain] points, for settings as the
 * parameters hold them: rate in hertz, depth and mix in percent.
 */
export function volumeCurve(
  settings: {
    rate: number;
    depth: number;
    mix: number;
    waveform: Waveform;
  },
  seconds = 1,
  count = 600,
): [number, number][] {
  const depth = settings.depth / 100;
  const mix = settings.mix / 100;
  const points: [number, number][] = [];
  for (let i = 0; i <= count; i++) {
    const time = (i / count) * seconds;
    const cycles = time * settings.rate;
    const phase = cycles - Math.floor(cycles);
    const value = lfo(settings.waveform, phase, settings.rate);
    points.push([time, gain(value, depth, mix)]);
  }
  return points;
}
