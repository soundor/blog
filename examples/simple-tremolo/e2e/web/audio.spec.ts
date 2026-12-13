// What the plugin plays in the browser: the Rust processor in lib/, compiled
// to WebAssembly, in an AudioWorklet, with the chord loop in web/loop.js as
// its input. The tests measure what comes out.

import { expect, test } from '@playwright/test';

import { knob, openPlugin, outputLevel, play } from './plugin';

test.beforeEach(async ({ page }) => {
  await openPlugin(page);
});

test('Play sends the loop through the processor', async ({ page }) => {
  await play(page);

  await expect.poll(() => outputLevel(page)).toBeGreaterThan(-40);
});

test('the tremolo silences the quiet half of a full-depth square, and Mix brings the sound back', async ({
  page,
}) => {
  await play(page);
  await expect.poll(() => outputLevel(page)).toBeGreaterThan(-40);

  // Full depth, a square at 0.1 Hz: five seconds loud, five silent.
  await knob(page, 'Depth').focus();
  await page.keyboard.press('End');
  await knob(page, 'Rate').focus();
  await page.keyboard.press('Home');
  await page.getByRole('radio', { name: 'Square' }).click();
  await expect
    .poll(() => outputLevel(page), { timeout: 15_000 })
    .toBeLessThan(-80);

  // No mix: the loop as it comes in.
  await knob(page, 'Mix').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => outputLevel(page)).toBeGreaterThan(-40);
});

test('the dial stays still in silence and turns with the sound', async ({
  page,
}) => {
  const dial = page.getByRole('img', { name: /^Volume dial/ });
  const picture = () =>
    dial.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect(dial).toBeVisible();

  // Before Play, the processor publishes no phase, so the dial doesn't move.
  const still = await picture();
  await page.waitForTimeout(300);
  expect(await picture()).toBe(still);

  await play(page);
  await expect.poll(() => outputLevel(page)).toBeGreaterThan(-40);
  const playing = await picture();
  await page.waitForTimeout(200);
  expect(await picture()).not.toBe(playing);
});
