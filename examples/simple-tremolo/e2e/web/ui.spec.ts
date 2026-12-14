// The web build in Chromium, as a browser plays it: `pnpm test:web`.

import { expect, test } from '@playwright/test';

import { knob, openPlugin, savedParameters } from './plugin';

test.beforeEach(async ({ page }) => {
  await openPlugin(page);
});

test('the knobs show their defaults and take the keyboard', async ({
  page,
}) => {
  await expect(knob(page, 'Rate')).toHaveAttribute('aria-valuetext', '4.00 Hz');
  await expect(knob(page, 'Depth')).toHaveAttribute('aria-valuetext', '75.0 %');
  await expect(knob(page, 'Mix')).toHaveAttribute('aria-valuetext', '100.0 %');

  await knob(page, 'Depth').focus();
  await page.keyboard.press('End');
  await expect(knob(page, 'Depth')).toHaveAttribute(
    'aria-valuetext',
    '100.0 %',
  );
});

test('Reset puts every control back', async ({ page }) => {
  await knob(page, 'Mix').focus();
  await page.keyboard.press('Home');
  await page.getByRole('radio', { name: 'Triangle' }).click();

  await page.getByRole('button', { name: 'Reset', exact: true }).click();

  await expect(knob(page, 'Mix')).toHaveAttribute('aria-valuetext', '100.0 %');
  await expect(page.getByRole('radio', { name: 'Sine' })).toBeChecked();
});

test('the settings come back after a reload', async ({ page }) => {
  await page.getByRole('radio', { name: 'Square' }).click();
  await knob(page, 'Rate').focus();
  await page.keyboard.press('End');
  await expect
    .poll(() => savedParameters(page))
    .toMatchObject({ rate: 12, waveform: 'square' });

  await page.reload();

  await expect(knob(page, 'Rate')).toHaveAttribute(
    'aria-valuetext',
    '12.00 Hz',
  );
  await expect(page.getByRole('radio', { name: 'Square' })).toBeChecked();
});

test('nothing is logged as an error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // The browser asks for a favicon the web build doesn't have.
    if (message.location().url.endsWith('/favicon.ico')) return;
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.reload();
  await expect(knob(page, 'Rate')).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();

  expect(errors).toEqual([]);
});
