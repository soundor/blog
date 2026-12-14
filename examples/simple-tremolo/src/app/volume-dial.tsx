import {
  Canvas,
  useAnimationFrame,
  useCanvasSize,
  useParameter,
} from '@soundor/react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { streams } from 'soundor:native';
import { parameters } from 'soundor:parameters';
import type { UiNode } from 'soundor:ui';

import { gain, lfo } from '../ui/curve';
import type { Waveform } from '../ui/curve';
import { colors } from '../ui/theme';

/** Points around the dial: enough for the square's sharpest edges. */
const POINTS = 720;
/** How long after the last position from the audio the dot keeps moving. */
const LIVE_MS = 250;
/** How long the dot takes to fade in with the sound, and out without it. */
const FADE_SECONDS = 0.15;
/** Where the processor's cycle count wraps: its `CYCLES`. */
export const CYCLES = 27_720;
/** A position more than this many cycles off is a jump of the song. */
const JUMP = 0.25;

type Settings = {
  rate: number;
  depth: number;
  mix: number;
  waveform: Waveform;
};

/**
 * The rate rounded up: so many whole cycles fit in one turn of the dial,
 * which then takes between half a second and a second (longer below 1 Hz),
 * slow enough to follow.
 */
export function cyclesPerTurn(rate: number) {
  return Math.max(1, Math.ceil(rate - 0.005));
}

/**
 * The dot's next position, in cycles: `step` on from `current`, leaning
 * gently toward `target`, where the audio says it is, so that blocks
 * arriving in bursts don't make it stutter. A target far off is a jump of
 * the song (a rewind, a seek), and the dot goes straight there.
 */
export function follow(current: number, target: number, step: number) {
  let error = (target - current) % CYCLES;
  if (error > CYCLES / 2) error -= CYCLES;
  if (error < -CYCLES / 2) error += CYCLES;
  const next = Math.abs(error) > JUMP ? target : current + step + error * 0.2;
  if (next < 0) return next + CYCLES;
  if (next >= CYCLES) return next - CYCLES;
  return next;
}

/**
 * Whole cycles of the volume, wrapped around a still dial: each loudest at
 * a petal's tip, the first at the top, clockwise. The shape is calculated
 * from the settings. While there is sound, a dot goes round it, following
 * the oscillator's position, which the processor publishes: it is where the
 * volume you hear is now. In silence, the dot fades away. The processor counts the cycles from the
 * song's start, so the first petal at the top is where the song begins.
 */
export function VolumeDial({ size }: { readonly size: number }) {
  const canvas = useRef<UiNode>(null);
  const buffer = useCanvasSize(canvas);
  const settings: Settings = {
    rate: useParameter(parameters.rate),
    depth: useParameter(parameters.depth),
    mix: useParameter(parameters.mix),
    waveform: useParameter(parameters.waveform),
  };
  const latest = useRef(settings);
  useLayoutEffect(() => {
    latest.current = settings;
  });

  // The dot's position in cycles, and the last one the audio published.
  const motion = useRef({
    position: 0,
    frame: 0,
    heard: undefined as number | undefined,
    anchor: 0,
    anchorTime: -Infinity,
    /** How visible the dot is, from 0 (no sound) to 1. */
    shown: 0,
    drawn: '',
  });

  useEffect(
    () =>
      streams.position.subscribe((position) => {
        motion.current.heard = position;
      }),
    [],
  );

  useAnimationFrame((time) => {
    const m = motion.current;
    const s = latest.current;
    const seconds = m.frame ? Math.min((time - m.frame) / 1000, 0.1) : 0;
    m.frame = time;
    if (m.heard !== undefined) {
      m.anchor = m.heard;
      m.anchorTime = time;
      m.heard = undefined;
    }
    const live = time - m.anchorTime < LIVE_MS;
    const fade = seconds / FADE_SECONDS;
    m.shown = live ? Math.min(1, m.shown + fade) : Math.max(0, m.shown - fade);
    if (live) {
      const target = m.anchor + (s.rate * (time - m.anchorTime)) / 1000;
      m.position = follow(m.position, target, s.rate * seconds);
    }
    const cycles = cyclesPerTurn(s.rate);
    const phase = wrap(m.position);
    const turn = ((Math.floor(m.position) % cycles) + phase) / cycles;
    const key = `${m.position}|${m.shown}|${s.rate}|${s.depth}|${s.mix}|${s.waveform}|${buffer.width}`;
    if (key === m.drawn) return;
    const context = canvas.current?.getContext(
      '2d',
    ) as CanvasRenderingContext2D | null;
    if (!context || buffer.width === 0) return;
    m.drawn = key;
    context.setTransform(buffer.scaleX, 0, 0, buffer.scaleY, 0, 0);
    drawDial(context, size, phase, turn, cycles, m.shown, s);
  });

  const lowest = Math.round(100 - (settings.depth * settings.mix) / 100);
  return (
    <Canvas
      ref={canvas}
      style={{ width: size, height: size }}
      accessibilityLabel={`Volume dial, calculated from the settings: ${settings.rate.toFixed(2)} dips a second, down to ${lowest} %`}
    />
  );
}

function wrap(phase: number) {
  return phase - Math.floor(phase);
}

/** The volume at `phase`, as the processor computes it, from 0 to 1. */
function volume(s: Settings, phase: number) {
  return gain(lfo(s.waveform, phase, s.rate), s.depth / 100, s.mix / 100);
}

function drawDial(
  c: CanvasRenderingContext2D,
  size: number,
  phase: number,
  turn: number,
  cycles: number,
  shown: number,
  s: Settings,
) {
  const center = size / 2;
  const outer = size / 2 - 2;
  const silent = size * 0.15; // the radius of 0 % volume
  const full = size * 0.4; // the radius of 100 %
  const radius = (v: number) => silent + (full - silent) * v;
  const top = -Math.PI / 2;

  c.clearRect(0, 0, size, size);

  // The face.
  const face = c.createRadialGradient(center, center, 0, center, center, outer);
  face.addColorStop(0, '#221c18');
  face.addColorStop(1, colors.inset);
  c.fillStyle = face;
  c.beginPath();
  c.arc(center, center, outer, 0, Math.PI * 2);
  c.fill();

  // Rings at 0, 50 and 100 %: the dashed one is silence.
  c.lineWidth = 1;
  c.strokeStyle = colors.line;
  for (const [v, dash] of [
    [0, [3, 4]],
    [0.5, [1, 5]],
    [1, []],
  ] as const) {
    c.setLineDash(dash);
    c.beginPath();
    c.arc(center, center, radius(v), 0, Math.PI * 2);
    c.stroke();
  }
  c.setLineDash([]);

  // A long tick where each cycle starts, short ones between.
  const between = cycles > 2 ? 2 : 4;
  for (let i = 0; i < cycles * between; i++) {
    const angle = top + (i / (cycles * between)) * Math.PI * 2;
    const start = i % between === 0;
    const from = outer - (start ? 12 : 6);
    c.strokeStyle = start ? colors.muted : colors.line;
    c.lineWidth = start ? 1.5 : 1;
    c.beginPath();
    c.moveTo(center + Math.cos(angle) * from, center + Math.sin(angle) * from);
    c.lineTo(
      center + Math.cos(angle) * (outer - 3),
      center + Math.sin(angle) * (outer - 3),
    );
    c.stroke();
  }

  // The shape: the turn's cycles of the volume, clockwise from the top.
  c.beginPath();
  for (let i = 0; i <= POINTS; i++) {
    const fraction = i / POINTS;
    const r = radius(volume(s, wrap(fraction * cycles)));
    const angle = top + fraction * Math.PI * 2;
    const x = center + Math.cos(angle) * r;
    const y = center + Math.sin(angle) * r;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  const petals = c.createRadialGradient(
    center,
    center,
    silent,
    center,
    center,
    full,
  );
  petals.addColorStop(0, 'rgba(255, 122, 56, 0.04)');
  petals.addColorStop(1, 'rgba(255, 122, 56, 0.34)');
  c.fillStyle = petals;
  c.fill();
  c.lineJoin = 'round';
  c.lineWidth = 2;
  c.strokeStyle = colors.ember;
  c.stroke();

  // A steady glow at the heart.
  const heart = c.createRadialGradient(
    center,
    center,
    0,
    center,
    center,
    silent - 4,
  );
  heart.addColorStop(0, 'rgba(255, 197, 143, 0.6)');
  heart.addColorStop(0.45, 'rgba(255, 122, 56, 0.28)');
  heart.addColorStop(1, 'rgba(255, 122, 56, 0)');
  c.fillStyle = heart;
  c.beginPath();
  c.arc(center, center, silent - 4, 0, Math.PI * 2);
  c.fill();

  // The hand and the dot: where the oscillator is now, while there's sound.
  if (shown === 0) return;
  const glow = (alpha: number) => `rgba(255, 197, 143, ${alpha * shown})`;
  const angle = top + turn * Math.PI * 2;
  const at = (r: number) =>
    [center + Math.cos(angle) * r, center + Math.sin(angle) * r] as const;
  const [x, y] = at(radius(volume(s, phase)));
  c.strokeStyle = glow(0.35);
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(...at(silent));
  c.lineTo(...at(outer - 3));
  c.stroke();
  const halo = c.createRadialGradient(x, y, 0, x, y, 14);
  halo.addColorStop(0, glow(0.55));
  halo.addColorStop(1, glow(0));
  c.fillStyle = halo;
  c.beginPath();
  c.arc(x, y, 14, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = glow(1);
  c.beginPath();
  c.arc(x, y, 5, 0, Math.PI * 2);
  c.fill();
}
