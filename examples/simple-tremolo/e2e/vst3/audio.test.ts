// The built plugin's audio, in Soundor's VST3 host without an editor: these
// tests need no display.

import { launchHost, rms, sine } from '@soundor/vitest-e2e';
import { expect, test } from 'vitest';

// Half a second: two whole cycles of the tremolo at its default 4 Hz.
const tone = () => sine(440, { seconds: 0.5, amplitude: 0.5 });

test('at 0 % depth, the audio passes through unchanged', async () => {
  const host = await launchHost();
  await host.parameter('Depth').set({ plain: 0 });
  // The processor glides to new settings over a few milliseconds.
  await host.process({ frames: 4_800 });
  const input = tone();

  const { outputs } = await host.process({ inputs: [[input, input]] });

  expect(outputs[0]![0]).toBeCloseToAudio(input);
  expect(outputs[0]![1]).toBeCloseToAudio(input);
});

test('a full-depth sine tremolo takes the level down by 4.3 dB', async () => {
  const host = await launchHost();
  await host.parameter('Depth').set({ plain: 100 });
  await host.process({ frames: 4_800 });
  const input = tone();

  const { outputs } = await host.process({ inputs: [[input, input]] });

  // The gain is 0.5 + 0.5 cos: its RMS over whole cycles is √0.375.
  const decibels = 20 * Math.log10(rms(outputs[0]![0]!) / rms(input));
  expect(decibels).toBeCloseTo(20 * Math.log10(Math.sqrt(0.375)), 1);
  expect(outputs[0]![1]).toBeCloseToAudio(outputs[0]![0]!);
});

test('a saved session brings the settings back', async () => {
  const first = await launchHost();
  await first.parameter('Rate').set({ plain: 7.5 });
  await first.parameter('Waveform').set({ plain: 1 });
  const state = await first.getState();

  const second = await launchHost();
  await second.setState(state);

  expect((await second.parameter('Rate').get()).plain).toBeCloseTo(7.5);
  expect((await second.parameter('Waveform').get()).plain).toBe(1);
});
