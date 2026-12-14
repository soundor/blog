import { expect, test } from 'vitest';

import { CYCLES, cyclesPerTurn, follow } from '../volume-dial';

test('a turn of the dial holds the rate rounded up, at least one cycle', () => {
  expect(cyclesPerTurn(0.1)).toBe(1);
  expect(cyclesPerTurn(1)).toBe(1);
  expect(cyclesPerTurn(2)).toBe(2);
  expect(cyclesPerTurn(4)).toBe(4);
  expect(cyclesPerTurn(4.3)).toBe(5);
  expect(cyclesPerTurn(12)).toBe(12);
});

test('the dot leans toward the audio, and jumps with the song', () => {
  // Close: a step on, plus a fifth of the way to the target.
  expect(follow(3, 3.1, 0.05)).toBeCloseTo(3.07);
  // Far: a rewind to the start goes straight there.
  expect(follow(41.2, 0.02, 0.05)).toBe(0.02);
  // Across the wrap of the count, the target is close, not far.
  expect(follow(CYCLES - 0.01, 0.01, 0)).toBeCloseTo(CYCLES - 0.006);
});
