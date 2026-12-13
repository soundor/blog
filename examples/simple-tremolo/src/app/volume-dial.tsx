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

/** Points around the dial: enough for a smooth square at 12 Hz. */
const POINTS = 720;
/** How long after the last phase from the audio the dial keeps turning. */
const LIVE_MS = 250;

type Settings = {
  rate: number;
  depth: number;
  mix: number;
  waveform: Waveform;
};

/**
 * One second of the volume, wrapped around a dial: a turn is a second, so
 * Rate is the number of petals. Their shape is calculated from the settings;
 * the turning follows the oscillator's phase, which the processor publishes,
 * so the petal at the top is the volume you hear now.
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

  // The dial's phase, and the last one the audio published.
  const motion = useRef({
    phase: 0,
    frame: 0,
    heard: undefined as number | undefined,
    anchor: 0,
    anchorTime: -Infinity,
    drawn: '',
  });

  useEffect(
    () =>
      streams.phase.subscribe((phase) => {
        motion.current.heard = phase;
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
    if (time - m.anchorTime < LIVE_MS) {
      // Run at the rate, and lean gently toward where the audio says it is,
      // so blocks arriving in bursts don't make the dial stutter.
      const target = m.anchor + (s.rate * (time - m.anchorTime)) / 1000;
      let error = target - m.phase;
      error -= Math.round(error);
      m.phase = wrap(m.phase + s.rate * seconds + error * 0.2);
    }
    const key = `${m.phase}|${s.rate}|${s.depth}|${s.mix}|${s.waveform}|${buffer.width}`;
    if (key === m.drawn) return;
    const context = canvas.current?.getContext(
      '2d',
    ) as CanvasRenderingContext2D | null;
    if (!context || buffer.width === 0) return;
    m.drawn = key;
    context.setTransform(buffer.scaleX, 0, 0, buffer.scaleY, 0, 0);
    drawDial(context, size, m.phase, s);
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

  // A tick every twentieth of a second; the quarters longer.
  for (let i = 0; i < 20; i++) {
    const angle = top + (i / 20) * Math.PI * 2;
    const quarter = i % 5 === 0;
    const from = outer - (quarter ? 12 : 6);
    c.strokeStyle = quarter ? colors.muted : colors.line;
    c.lineWidth = quarter ? 1.5 : 1;
    c.beginPath();
    c.moveTo(center + Math.cos(angle) * from, center + Math.sin(angle) * from);
    c.lineTo(
      center + Math.cos(angle) * (outer - 3),
      center + Math.sin(angle) * (outer - 3),
    );
    c.stroke();
  }

  // The petals: going clockwise from the top, the next second's volume.
  c.beginPath();
  for (let i = 0; i <= POINTS; i++) {
    const fraction = i / POINTS;
    const r = radius(volume(s, wrap(phase + s.rate * fraction)));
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

  // The heart glows as loud as the sound is now.
  const now = volume(s, phase);
  const heart = c.createRadialGradient(
    center,
    center,
    0,
    center,
    center,
    silent - 4,
  );
  heart.addColorStop(0, `rgba(255, 197, 143, ${0.15 + 0.85 * now})`);
  heart.addColorStop(0.45, `rgba(255, 122, 56, ${0.5 * now})`);
  heart.addColorStop(1, 'rgba(255, 122, 56, 0)');
  c.fillStyle = heart;
  c.beginPath();
  c.arc(center, center, silent - 4, 0, Math.PI * 2);
  c.fill();

  // The marker: now, at the top.
  const markerY = center - radius(now);
  c.strokeStyle = 'rgba(255, 197, 143, 0.35)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(center, center - silent);
  c.lineTo(center, center - outer + 14);
  c.stroke();
  const halo = c.createRadialGradient(center, markerY, 0, center, markerY, 14);
  halo.addColorStop(0, 'rgba(255, 197, 143, 0.55)');
  halo.addColorStop(1, 'rgba(255, 197, 143, 0)');
  c.fillStyle = halo;
  c.beginPath();
  c.arc(center, markerY, 14, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = colors.glow;
  c.beginPath();
  c.arc(center, markerY, 4, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(center, center - outer + 13);
  c.lineTo(center - 5, center - outer + 4);
  c.lineTo(center + 5, center - outer + 4);
  c.closePath();
  c.fill();
}
