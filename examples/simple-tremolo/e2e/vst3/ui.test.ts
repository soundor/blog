// The built plugin in Soundor's VST3 host, its editor open, as a DAW shows it:
// `pnpm test:vst3`. The tests run in Node and drive the real UI.

import { launchPlugin } from '@soundor/vitest-e2e';
import { expect, test } from 'vitest';

test('dragging the Depth knob up sets full depth', async () => {
  const plugin = await launchPlugin();
  const depth = plugin.getByRole('adjustable', { name: 'Depth' });

  await depth.drag({ deltaY: -400 });

  await expect(depth).toHaveValueText('100.0 %');
  await expect(plugin.parameter('Depth')).toHaveNormalizedValue(1);
});

test('choosing Square sets the waveform, and Reset brings back Sine', async () => {
  const plugin = await launchPlugin();

  await plugin.getByRole('radio', { name: 'Square' }).click();
  expect((await plugin.parameter('Waveform').get()).plain).toBe(2);

  await plugin.getByRole('button', { name: 'Reset' }).click();
  expect((await plugin.parameter('Waveform').get()).plain).toBe(0);
});

test('automation from the host moves the knobs', async () => {
  const plugin = await launchPlugin();

  await plugin.parameter('Rate').set({ plain: 8 });

  await expect(plugin.getByText('8.00 Hz')).toBeVisible();
});
