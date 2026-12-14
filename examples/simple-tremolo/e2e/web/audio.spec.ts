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

test('Stop and Play start the tremolo over with the song', async ({ page }) => {
  // Full depth, a square at 0.1 Hz: from the song's start, 2.5 seconds loud,
  // then 5 silent.
  await knob(page, 'Depth').focus();
  await page.keyboard.press('End');
  await knob(page, 'Rate').focus();
  await page.keyboard.press('Home');
  await page.getByRole('radio', { name: 'Square' }).click();
  await play(page);
  await expect
    .poll(() => outputLevel(page), { timeout: 15_000 })
    .toBeLessThan(-80);

  // Back to the start: loud again straight away, not 5 seconds later.
  const host = page.getByRole('toolbar', { name: 'Host' });
  await host.getByRole('button', { name: 'Stop', exact: true }).click();
  await play(page);
  await expect
    .poll(() => outputLevel(page), { timeout: 1_500 })
    .toBeGreaterThan(-40);
});

test('the dot on the dial appears and moves with the sound, and goes with it', async ({
  page,
}) => {
  const dial = page.getByRole('img', { name: /^Volume dial/ });
  const picture = () =>
    dial.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect(dial).toBeVisible();

  // Before Play, the processor publishes no position: no dot, nothing moves.
  const still = await picture();
  await page.waitForTimeout(300);
  expect(await picture()).toBe(still);

  await play(page);
  await expect.poll(() => outputLevel(page)).toBeGreaterThan(-40);
  const playing = await picture();
  await page.waitForTimeout(200);
  expect(await picture()).not.toBe(playing);

  // Paused, the processor goes on running on silence, but publishes no
  // position: the dot fades away, and the dial is as it was before Play.
  await page
    .getByRole('toolbar', { name: 'Host' })
    .getByRole('button', { name: 'Pause', exact: true })
    .click();
  await expect.poll(() => outputLevel(page)).toBeLessThan(-100);
  await page.waitForTimeout(400);
  const paused = await picture();
  await page.waitForTimeout(300);
  expect(await picture()).toBe(paused);
  expect(paused).toBe(still);
});
