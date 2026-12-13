// The UI in Soundor's simulated runtime: `pnpm test`. The tests find
// controls as a user does, by role and name.

import {
  render,
  screen,
  testParameters,
  userEvent,
} from '@soundor/testing-library/react';
import { parameters } from 'soundor:parameters';
import { expect, test } from 'vitest';

import { App } from '../app';

test('every control is there, with its value and unit', async () => {
  await render(<App />);
  expect(screen.getByText('Simple Tremolo')).toBeDefined();
  const value = (name: string) =>
    screen.getByRole('adjustable', { name }).accessibility.value?.text;
  expect(value('Rate')).toBe('4.00 Hz');
  expect(value('Depth')).toBe('75.0 %');
  expect(value('Mix')).toBe('100.0 %');
  expect(screen.getByRole('radio', { name: 'Sine' })).toBeChecked();
});

test('the keyboard reaches Reset, then the knobs', async () => {
  await render(<App />);
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Reset' })).toHaveFocus();
  await user.tab();
  await user.tab();
  expect(screen.getByRole('adjustable', { name: 'Rate' })).toHaveFocus();
});

test('choosing a waveform sets the parameter', async () => {
  await render(<App />);
  await userEvent.setup().click(screen.getByRole('radio', { name: 'Square' }));
  expect(parameters.waveform.get()).toBe('square');
});

test('the arrow keys turn the depth', async () => {
  await render(<App />);
  const user = userEvent.setup();
  screen.getByRole('adjustable', { name: 'Depth' }).focus();
  await user.keyboard('{ArrowLeft}');
  expect(parameters.depth.get()).toBeLessThan(75);
});

test('automation from the host moves the knobs', async () => {
  await render(<App />);
  testParameters.set('mix', 40);
  expect(
    screen.getByRole('adjustable', { name: 'Mix' }).accessibility.value?.text,
  ).toBe('40.0 %');
});

test('Reset puts every control back', async () => {
  testParameters.set('rate', 9);
  testParameters.set('depth', 10);
  testParameters.set('mix', 20);
  testParameters.set('waveform', 'triangle');
  await render(<App />);

  await userEvent.setup().click(screen.getByRole('button', { name: 'Reset' }));

  expect(parameters.rate.get()).toBe(4);
  expect(parameters.depth.get()).toBe(75);
  expect(parameters.mix.get()).toBe(100);
  expect(parameters.waveform.get()).toBe('sine');
});

test('the dial describes the volume the settings make', async () => {
  await render(<App />);
  const dial = () => screen.getByLabelText(/^Volume dial/);
  expect(dial()).toBeDefined();
  expect(
    screen.getByLabelText(/4\.00 dips a second, down to 25 %$/),
  ).toBeDefined();
  await testParameters.set('depth', 50);
  await testParameters.set('mix', 50);
  expect(screen.getByLabelText(/down to 75 %$/)).toBeDefined();
});
