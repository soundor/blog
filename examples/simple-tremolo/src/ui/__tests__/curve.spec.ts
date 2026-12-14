// The graph's curve: the same numbers lib/tests/processor.rs expects from
// the processor, so the graph and the audio agree.

import { expect, test } from 'vitest';

import { gain, lfo, volumeCurve } from '../curve';

test('every shape starts loud and is quietest halfway', () => {
  for (const shape of ['sine', 'triangle', 'square'] as const) {
    expect(lfo(shape, 0, 4)).toBeCloseTo(1);
    expect(lfo(shape, 0.5, 4)).toBeCloseTo(0);
  }
});

test('the triangle falls in a straight line', () => {
  expect(lfo('triangle', 0.125, 1)).toBeCloseTo(0.75);
  expect(lfo('triangle', 0.25, 1)).toBeCloseTo(0.5);
});

test('the square switches in 2 ms', () => {
  // At 1 Hz, 2 ms is 0.002 of a cycle, centred on a quarter.
  expect(lfo('square', 0.249, 1)).toBeCloseTo(1);
  expect(lfo('square', 0.25, 1)).toBeCloseTo(0.5);
  expect(lfo('square', 0.251, 1)).toBeCloseTo(0);
});

test('depth and mix set how far the volume dips', () => {
  expect(gain(0, 0, 1)).toBe(1);
  expect(gain(0, 1, 0)).toBe(1);
  expect(gain(0, 0.5, 1)).toBe(0.5);
  expect(gain(0, 1, 0.5)).toBe(0.5);
});

test('the curve has rate dips a second', () => {
  const points = volumeCurve(
    { rate: 4, depth: 100, mix: 100, waveform: 'sine' },
    1,
    800,
  );
  const dips = points.filter(([, value]) => value < 1e-9);
  expect(dips.map(([time]) => time)).toEqual([0.125, 0.375, 0.625, 0.875]);
});
